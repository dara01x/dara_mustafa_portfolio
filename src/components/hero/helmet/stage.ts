// Shared 3D helpers: motion, studio light, materials with baked soft shadow, model loading.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => {
  t = clamp(t, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Slow, never-repeating drift, so that standing still never looks frozen. */
export const drift = (t: number, seed = 0) =>
  (Math.sin(t * 0.61 + seed) + Math.sin(t * 0.37 + seed * 2.3) * 0.8 + Math.sin(t * 0.93 + seed * 4.1) * 0.35) / 2.15;

/** A spring that settles the same way at any frame rate. hz: how quick. damping: 1 = no overshoot. */
export class Spring {
  v = 0;
  target: number;
  constructor(public x = 0, public hz = 1.6, public damping = 1) {
    this.target = x;
  }
  step(dt: number) {
    const w = this.hz * Math.PI * 2;
    const n = Math.ceil(dt / 0.004);
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (w * w * (this.target - this.x) - 2 * this.damping * w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/** x, y, z, width, height, brightness, colour */
type Panel = [number, number, number, number, number, number, number?];

/** A dark room with glowing panels, turned into reflections. */
export const studio = (renderer: THREE.WebGLRenderer, room: number, panels: Panel[]) => {
  const scene = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  scene.add(
    new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: room, side: THREE.BackSide })),
  );
  for (const [x, y, z, w, h, brightness, color = 0xffffff] of panels) {
    const panel = new THREE.Mesh(
      box,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(brightness) }),
    );
    panel.position.set(x, y, z);
    panel.scale.set(w, h, 0.05);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.012, 0.1, 100).texture;
  pmrem.dispose();
  return texture;
};

interface SoftOptions {
  uniforms?: Record<string, THREE.IUniform>;
  vertexHead?: string;
  vertexBody?: string;
  head?: string;
  body?: string;
  /** Clear glass ignores the baked shadow: it would show up as ragged patches in the reflection. */
  clear?: boolean;
}

/** Multiplies every indirect light by the soft shadow baked into the model (the _ao attribute). */
export const soft = <M extends THREE.Material>(
  material: M,
  { uniforms = {}, vertexHead = "", vertexBody = "", head = "", body = "", clear = false }: SoftOptions = {},
): M => {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nattribute float _ao;varying float vAO;varying vec3 vN0;${vertexHead}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvAO=_ao;vN0=normal;${vertexBody}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vAO;varying vec3 vN0;${head}`)
      .replace(
        "#include <aomap_fragment>",
        `float ao=${clear ? "1." : "vAO"};
        reflectedLight.indirectDiffuse*=ao;
        reflectedLight.directDiffuse*=mix(.55,1.,ao);
        float so=clamp(pow(dot(geometryNormal,geometryViewDir)+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);
        reflectedLight.indirectSpecular*=mix(so,1.,.08);
        reflectedLight.directSpecular*=mix(.35,1.,ao);
        #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=mix(so,1.,.08);
        #endif`,
      )
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${body}`);
  };
  material.customProgramCacheKey = () => vertexHead + vertexBody + head + body + clear;
  return material;
};

export const loadModel = async (url: string) => {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const nodes: Record<string, THREE.Object3D> = {};
  gltf.scene.traverse((o) => {
    if (!nodes[o.name]) nodes[o.name] = o;
    o.frustumCulled = false;
  });
  return { root: gltf.scene, nodes };
};
