// The helmet: a 3D head that comes apart, and whose parts are the links of the menu.
import * as THREE from "three";
import helmetUrl from "@/assets/helmet/helmet.glb?url";
import { prefersCalm } from "../links";
import { measureDial, type Dial } from "./dial";
import { Spring, clamp, drift, ease, loadModel, mix, soft, studio } from "./stage";

type Vec3 = [number, number, number];

interface PartMove {
  /** Where the part goes when the helmet comes apart, and how it turns. */
  move: Vec3;
  turn?: [number, number];
  /** 0 leaves first (the outside), 0.3 last (the inside). */
  late: number;
  /** Screws only: where they sit, which way the head points, and how many turns they make on the way out. */
  screw?: { at: Vec3; head: Vec3; turns: number };
}

const PARTS: Record<string, PartMove> = {
  screwA: { move: [-0.16, 0.78, 1.06], late: 0, screw: { at: [0.1, 0.56, 0.4], head: [-0.5, 0.25, 0.85], turns: 5 } },
  screwB: { move: [0.86, -0.22, 0.1], late: 0, screw: { at: [0.42, -0.6, 0.12], head: [0.9, -0.42, 0.2], turns: 5 } },
  visor: { move: [0, 0, 0.8], turn: [0, 0], late: 0 },
  brow: { move: [0, 0.48, 0.34], turn: [-0.2, 0], late: 0.05 },
  mask: { move: [0, -0.17, 0.72], turn: [0.12, 0], late: 0.08 },
  cheekL: { move: [0.46, -0.1, 0.2], turn: [0, 0.16], late: 0.12 },
  cheekR: { move: [-0.46, -0.1, 0.2], turn: [0, -0.16], late: 0.12 },
  jaw: { move: [0, -0.36, 0.3], turn: [0.2, 0], late: 0.14 },
  crownL: { move: [0.28, 0.5, -0.14], turn: [0.04, 0], late: 0.17 },
  crownR: { move: [-0.28, 0.5, -0.14], turn: [0.04, 0], late: 0.17 },
  earL: { move: [0.84, 0, -0.04], late: 0.2 },
  earR: { move: [-0.84, 0, -0.04], late: 0.2 },
  rearL: { move: [0.32, 0.12, -0.5], turn: [0, -0.14], late: 0.22 },
  rearR: { move: [-0.32, 0.12, -0.5], turn: [0, 0.14], late: 0.22 },
  earinL: { move: [0.46, 0, -0.02], late: 0.25 },
  earinR: { move: [-0.46, 0, -0.02], late: 0.25 },
  chip: { move: [0, 0.2, 0.2], late: 0.27 },
  eyes: { move: [0, 0, 0.24], late: 0.3 },
};
const LATEST = 0.3;

interface Anchor {
  /** The corner of the dial where the link stands. */
  row: "top" | "bottom";
  side: "left" | "right";
  /** Always shown. The others appear when their part is pointed at, tapped or focused. */
  always?: boolean;
  /** The part and the point on it where the line ends, and the parts that belong to this link. */
  part: string;
  point: Vec3;
  owns: string[];
  /** Parts so dark or bright that the line turns white over them. */
  white?: string[];
}

const ANCHORS: Record<string, Anchor> = {
  projects: { row: "top", side: "left", always: true, part: "visor", point: [0.3, 0, 0.22], owns: ["visor", "eyes"], white: ["visor"] },
  skills: { row: "bottom", side: "right", always: true, part: "earinL", point: [0.1, 0, 0], owns: ["earinL", "earinR"], white: ["earinL", "earL"] },
  about: { row: "top", side: "right", part: "crownL", point: [0, 0.1, 0.06], owns: ["crownL", "crownR", "brow", "chip", "core"] },
  experience: { row: "top", side: "right", part: "rearL", point: [0.1, 0.2, 0], owns: ["rearL", "rearR"] },
  clients: { row: "top", side: "right", part: "earL", point: [0.05, 0.16, 0], owns: ["earL", "earR"] },
  contact: { row: "bottom", side: "left", part: "jaw", point: [0.1, -0.1, 0.36], owns: ["jaw", "mask", "cheekL", "cheekR", "neck"] },
};

const SPREAD = 0.8; // how far the parts travel
const TURN = { shut: -0.58, open: -0.86 }; // which way the helmet faces
const PITCH = 0.1;
const APART = 0.88; // where the slider rests once the helmet has come apart
const CLOSE_AT = 0.55; // seconds: it arrives in pieces and closes...
const OPEN_AFTER = 2.7; // ...then comes apart into the menu

interface HelmetOptions {
  root: HTMLElement;
  header: HTMLElement;
  text: HTMLElement;
  footer: HTMLElement;
  canvas: HTMLCanvasElement;
  lines: SVGSVGElement;
  arc: SVGCircleElement;
  slider: HTMLElement;
  range: HTMLInputElement;
  links: HTMLAnchorElement[];
}

export interface Helmet {
  dispose: () => void;
}

/** The print on the cheek plate. */
const drawDecals = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  g.font = "italic 700 44px 'Albert Sans', Arial, sans-serif";
  g.fillText("DM-01", 366, 648);
  for (let x = 370; x < 458; x += 14) {
    g.beginPath();
    for (const [dx, dy] of [[5, 656], [13, 656], [6, 672], [-2, 672]]) g.lineTo(x + dx, dy);
    g.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
};

/** The outline around a set of points on the screen (convex hull). */
const hull = (points: { x: number; y: number }[]) => {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: typeof points) => {
    const out: typeof points = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
};

/** How far along the line from a to b (0 to 1) it enters the outline. */
const entersAt = (a: { x: number; y: number }, b: { x: number; y: number }, outline: { x: number; y: number }[]) => {
  let first = 1;
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    const d = (b.x - a.x) * (q.y - p.y) - (b.y - a.y) * (q.x - p.x);
    if (!d) return;
    const t = ((p.x - a.x) * (q.y - p.y) - (p.y - a.y) * (q.x - p.x)) / d;
    const u = ((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / d;
    if (u >= 0 && u <= 1 && t >= 0) first = Math.min(first, t);
  });
  return first;
};

export const createHelmet = async (options: HelmetOptions): Promise<Helmet> => {
  const { root, canvas, lines, arc, range } = options;
  const calm = prefersCalm();
  const listeners = new AbortController();
  const { signal } = listeners;

  // ---------------------------------------------------------------- stage
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
  // a light product studio: big soft boxes, and dark gaps between them that draw the edges
  scene.environment = studio(renderer, 0x3a3633, [
    [-6, 6, 5, 6, 5, 7],
    [7, 4, 3, 2.4, 8, 6.5],
    [0, 10, 0, 8, 6, 5.5],
    [-9, 0, -1, 3, 9, 5],
    [1.6, 1.2, 9, 1.5, 7, 5],
    [0, -9, 2, 10, 8, 0.9, 0xfff1e6],
    [0, 3, -10, 10, 4, 4],
  ]);

  const key = new THREE.DirectionalLight(0xfffaf5, 1.7);
  key.position.set(-3.2, 5.6, 4.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 14 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  const rim = new THREE.DirectionalLight(0xffffff, 1.4);
  rim.position.set(4, 2, -4);
  const lamp = new THREE.PointLight(0xffffff, 0, 2.6, 1.6); // lights the part that is pointed at
  scene.add(key, rim, lamp);

  const [{ root: model, nodes }] = await Promise.all([
    loadModel(helmetUrl),
    document.fonts.load("italic 700 44px 'Albert Sans'").catch(() => undefined),
  ]);

  // ---------------------------------------------------------------- materials
  const uniforms = { ink: { value: drawDecals() }, on: { value: 0 }, look: { value: new THREE.Vector2() } };
  // headPos: where a point sits on the closed helmet, so that prints and eyes stay on their plate as it moves
  const onHead = { uniforms, vertexHead: "attribute vec3 headPos;varying vec3 vH;", vertexBody: "vH=headPos;" };
  const physical = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  const light = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const materials: Record<string, THREE.Material> = {
    light,
    bone: soft(physical({ color: 0xcdc3ba, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 })),
    orange: soft(physical({ color: 0xff6f00, roughness: 0.32, metalness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.07 }), {
      ...onHead,
      head: "varying vec3 vH;uniform sampler2D ink;",
      body: `{
        float side=sign(vH.x);
        vec2 q=vec2(.5-vH.z*.45*side,.5+vH.y*.45);
        float a=texture2D(ink,q).a*smoothstep(.50,.64,vN0.x*side);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),a*.96);
      }`,
    }),
    glass: soft(physical({ color: 0x050405, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }), {
      ...onHead,
      clear: true,
      head: "varying vec3 vH;uniform float on;uniform vec2 look;",
      body: `{
        vec2 p=vec2(abs(vH.x-look.x*.05)-.285,vH.y-.085+look.y*.04);
        p.y-=p.x*.34;
        vec2 w=abs(vec2(p.x-p.y*.6,p.y))-vec2(.098,.0165);
        float d=length(max(w,0.))+min(max(w.x,w.y),0.);
        totalEmissiveRadiance+=vec3(1.,.93,.88)*(smoothstep(.006,-.006,d)*2.4+.22*exp(-max(d,0.)*16.))*on*step(.1,vH.z);
        // studio windows reflected in the glass: a slanted one along the side, a narrow one around the front corner
        float inside=smoothstep(-.153,-.110,vH.y)*smoothstep(.0,.04,.250+.14*abs(vH.x)-vH.y);
        float edge=.30-.42*(vH.y-.06)+look.x*.08;
        float side=smoothstep(edge+.004,edge-.004,vH.z)*smoothstep(-.05,.30,vH.z);
        float at=vH.x-.30*(vH.y-.06)+look.x*.10;
        float front=smoothstep(.120,.126,at)*smoothstep(.25,.13,at)*smoothstep(.3,.5,vH.z);
        totalEmissiveRadiance+=vec3(.20*side*side+.30*front)*inside;
      }`,
    }),
    dark: soft(physical({ color: 0x1c1d20, roughness: 0.46, metalness: 0.2 })),
    metal: soft(physical({ color: 0xb4b6ba, roughness: 0.24, metalness: 1 })),
    lens: soft(physical({ color: 0x07080b, roughness: 0.03, clearcoat: 1, metalness: 0.3 })),
  };

  // ---------------------------------------------------------------- model
  const v = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const parts = Object.entries(PARTS)
    .filter(([name]) => nodes[name])
    .map(([name, part]) => {
      const node = nodes[name];
      if (part.screw) node.position.set(...part.screw.at);
      return {
        name,
        ...part,
        node,
        home: node.position.clone(),
        axis: part.screw && new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...part.screw.head).normalize()),
        apart: new Spring(1, 2.4, 0.9),
        near: new Spring(0, 1.5, 0.9),
      };
    });
  const partOf = (mesh: THREE.Object3D) => {
    for (let o: THREE.Object3D | null = mesh; o; o = o.parent) {
      const part = parts.find((p) => p.node === o);
      if (part) return part.name;
    }
    return "core";
  };

  // A sample of points on every mesh: enough to measure the outline and to know which part is under the cursor.
  const samples: { mesh: THREE.Mesh; part: string; points: THREE.Vector3[] }[] = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const position = mesh.geometry.attributes.position;
    const headPos = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).toArray(headPos, i * 3);
    mesh.geometry.setAttribute("headPos", new THREE.BufferAttribute(headPos, 3));

    const points: THREE.Vector3[] = [];
    const every = Math.max(1, Math.floor(position.count / 900));
    for (let i = 0; i < position.count; i += every) points.push(new THREE.Vector3().fromBufferAttribute(position, i));
    samples.push({ mesh, part: partOf(mesh), points });

    mesh.material = materials[(mesh.material as THREE.Material).name] ?? materials.dark;
    mesh.castShadow = mesh.material !== materials.glass;
    mesh.receiveShadow = true;
  });

  const rig = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.add(model);
  rig.add(tilt);
  scene.add(rig);

  const spin = new THREE.Quaternion();
  const place = (part: (typeof parts)[number], amount: number, lift = 0) => {
    const [x, y, z] = part.move;
    const k = amount * SPREAD;
    part.node.position.set(part.home.x + x * k, part.home.y + y * k + lift, part.home.z + z * k);
    if (part.axis) {
      part.node.visible = amount > 0.04; // hidden inside the shut helmet
      part.node.quaternion.copy(part.axis).multiply(spin.setFromAxisAngle(UP, amount * part.screw!.turns * Math.PI * 2));
    } else if (part.turn) part.node.rotation.set(part.turn[0] * amount, part.turn[1] * amount, 0);
  };
  /** How far a part is out when the slider stands at k: the outside leaves first and returns last. */
  const partAt = (part: { late: number }, k: number) => clamp((k - part.late) / (1 - LATEST), 0, 1);

  // ---------------------------------------------------------------- outline and layout
  // The helmet's real outline when shut and when apart, in units of the scale, so that it can be fitted and centred exactly.
  camera.position.set(0, 0, 1.8 / Math.tan((camera.fov * Math.PI) / 360));
  camera.updateMatrixWorld(true);
  const outline = (k: number, turn: number) => {
    parts.forEach((p) => place(p, partAt(p, k)));
    rig.rotation.set(PITCH, turn, 0);
    rig.updateMatrixWorld(true);
    let [x0, x1, y0, y1] = [9, -9, 9, -9];
    for (const { mesh, part, points } of samples) {
      if (PARTS[part]?.screw) continue;
      for (const point of points) {
        v.copy(point).applyMatrix4(mesh.matrixWorld).project(camera);
        x0 = Math.min(x0, v.x / 2);
        x1 = Math.max(x1, v.x / 2);
        y0 = Math.min(y0, -v.y / 2);
        y1 = Math.max(y1, -v.y / 2);
      }
    }
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  const SHUT = outline(0, TURN.shut);
  const OPEN = outline(APART, TURN.open);

  const svg = (tag: "polyline" | "circle", className: string) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    el.setAttribute("class", className);
    return lines.appendChild(el);
  };
  const tags = options.links.map((el, order) => ({
    ...ANCHORS[el.dataset.id!],
    el,
    order,
    line: svg("polyline", "hh-line"),
    over: svg("polyline", "hh-line is-over"),
    dot: svg("circle", "hh-dot"),
    shown: new Spring(0, 1.8, 1),
    x: 0, // the inner end of the line under the link
    y: 0,
    w: 0,
  }));
  type Tag = (typeof tags)[number];

  let size = 1; // the canvas is a square around the dial
  let left = 0;
  let top = 0;
  let dial: Dial;
  const scale = { shut: 1, open: 1, now: 1 };

  const layout = () => {
    dial = measureDial(options);
    size = canvas.clientWidth;
    left = dial.x - size / 2;
    top = dial.y - size / 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);

    scale.open = Math.min((dial.r * 1.72) / OPEN.w, (dial.r * 1.62) / OPEN.h);
    scale.shut = Math.min((dial.r * 1.36) / SHUT.h, scale.open * 1.7);

    // The links stand in the corners around the dial, as close to its middle as their width allows.
    for (const g of tags) g.w = Math.ceil(g.el.getBoundingClientRect().width);
    const widest = Math.max(...tags.map((g) => g.w));
    const room = (dial.right - dial.left) / 2;
    const chord = (t: number) => Math.sqrt(1 - t * t) * dial.r;
    let t = 0.61;
    while (t < 0.96 && chord(t) + dial.r * 0.06 + widest > room) t += 0.01;
    for (const g of tags) {
      const inner = Math.min(chord(t) + dial.r * 0.25, room - g.w);
      g.x = Math.round(dial.x + (g.side === "left" ? -inner : inner));
      const height = g.el.offsetHeight;
      const highest = options.header.offsetTop + options.header.offsetHeight + height;
      g.y = Math.round(Math.max(highest, dial.y + (g.row === "top" ? -t : t + 0.06) * dial.r));
      const y = g.y - height;
      g.el.style.transform = `translate(${g.side === "left" ? g.x - g.w : g.x}px, ${y}px)`;
    }
  };

  /** Glides from the shut size to the open size, always centred in the dial. */
  const aim = (k: number) => {
    scale.now = mix(scale.shut, scale.open, k);
    const x = size / 2 - mix(SHUT.cx * scale.shut, OPEN.cx * scale.open, k);
    const y = size / 2 - mix(SHUT.cy * scale.shut, OPEN.cy * scale.open, k);
    camera.zoom = scale.now / size;
    camera.setViewOffset(size, size, size / 2 - x, size / 2 - y, size, size);
  };

  /** Where a point of the model is in the hero, in pixels. */
  const toScreen = (point: THREE.Vector3, object: THREE.Object3D) => {
    v.copy(point).applyMatrix4(object.matrixWorld).project(camera);
    return { x: left + ((v.x + 1) / 2) * size, y: top + ((1 - v.y) / 2) * size, depth: v.z };
  };

  // ---------------------------------------------------------------- state
  let time = 0;
  let decided = false; // the intro is over, or the visitor took the slider
  let closed = false; // the intro has shut it once
  const apart = new Spring(1, 0.5, 1); // the slider: 0 assembled, 1 exploded
  let hot: Tag | null = null;
  let coolAt = Infinity; // when the highlight goes out
  let mouse: { x: number; y: number } | null = null;
  let mouseSeen = -9;
  let mouseMoved = false;
  let lastLook = -1;
  const yaw = new Spring(-0.8, 0.75, 0.82);
  const pitch = new Spring(PITCH, 0.75, 0.82);
  const bulb = new Spring(0, 1.8, 1);
  const isOpen = () => apart.target > 0.5;

  const highlight = (tag: Tag | null) => {
    coolAt = Infinity;
    if (tag === hot) return;
    hot = tag;
    bulb.target = hot ? 1 : 0;
    for (const g of tags) for (const el of [g.el, g.line, g.over, g.dot]) el.classList.toggle("is-hot", g === hot);
    if (calm) settle();
  };

  const setApart = (k: number, quick = false) => {
    decided = true;
    apart.target = k;
    apart.hz = quick ? 3 : 0.55;
    if (!isOpen()) highlight(null);
    if (calm) settle();
  };

  /** The link whose part is under a point: the front-most part, with a little tolerance. */
  const tagUnder = (x: number, y: number): Tag | null => {
    const reach = Math.max(14, dial.r * 0.09); // the points are further apart on a large helmet
    let exact = "";
    let close = "";
    let exactDepth = 9;
    let closeDepth = 9;
    for (const { mesh, part, points } of samples) {
      if (PARTS[part]?.screw) continue;
      for (const point of points) {
        const p = toScreen(point, mesh);
        const distance = Math.hypot(p.x - x, p.y - y);
        if (distance < 5 && p.depth < exactDepth) [exactDepth, exact] = [p.depth, part];
        if (distance < reach && p.depth < closeDepth) [closeDepth, close] = [p.depth, part];
      }
    }
    const part = exact || close;
    return tags.find((g) => g.owns.includes(part)) ?? null;
  };

  // ---------------------------------------------------------------- one frame
  const tick = (dt: number, draw = true) => {
    time += dt;
    if (!decided && !closed && time > CLOSE_AT) {
      closed = true;
      apart.target = 0;
    }
    if (!decided && time > CLOSE_AT + OPEN_AFTER) setApart(APART);
    if (time > coolAt) highlight(null);
    if (mouse && mouseMoved && time - lastLook > 0.06) {
      mouseMoved = false;
      lastLook = time;
      const under = tagUnder(mouse.x, mouse.y);
      if (under && isOpen()) highlight(under);
      else if (hot && coolAt === Infinity) coolAt = time + 0.6; // time to move on to its link
      canvas.style.cursor = under ? "pointer" : "";
    }

    const k = apart.step(dt);
    const openness = clamp(k / APART, 0, 1);
    arc.style.strokeDasharray = `${clamp(k, 0, 1) * 75.5} 360`;
    if (document.activeElement !== range || !decided) range.value = String(Math.round(k * 100));
    range.style.setProperty("--k", String(clamp(k, 0, 1)));

    // the head follows the cursor, or looks around by itself
    const watching = mouse && time - mouseSeen < 6;
    const lookX = watching ? clamp((mouse!.x - dial.x) / root.clientWidth, -0.8, 0.8) * 1.4 : drift(time * 0.6, 2) * 0.35;
    const lookY = watching ? clamp((mouse!.y - dial.y) / root.clientHeight, -0.8, 0.8) * 1.4 : drift(time * 0.5, 6) * 0.3;
    yaw.target = mix(TURN.shut, TURN.open, openness) + lookX * mix(0.34, 0.12, openness);
    pitch.target = PITCH + lookY * mix(0.2, 0.09, openness);
    rig.rotation.set(pitch.step(dt), yaw.step(dt), 0);
    tilt.rotation.z = drift(time * 0.7, 4) * 0.012 - yaw.v * 0.02;
    tilt.position.y = drift(time * 0.8, 8) * 0.012;
    aim(ease(openness));
    rig.updateMatrixWorld(true);

    for (const part of parts) {
      part.apart.target = partAt(part, k);
      const amount = part.apart.step(dt);
      let near = 0;
      if (isOpen()) {
        if (hot?.owns.includes(part.name)) near = 0.14; // the part being pointed at comes forward
      } else if (watching && !calm && (part.home.z > -0.3 || part.home.x > 0)) {
        const p = toScreen(part.home, tilt); // shut plates lift a little near the cursor
        const dx = (p.x - mouse!.x) / scale.now;
        const dy = (p.y - mouse!.y) / scale.now;
        near = Math.exp(-(dx * dx + dy * dy) * 62) * 0.18;
      }
      part.near.target = near;
      const total = amount + part.near.step(dt);
      place(part, total, drift(time * 0.9, part.late * 30 + part.home.x) * 0.014 * clamp(total, 0, 1));
    }

    const lit = ease((time - 1.9) * 1.1);
    uniforms.on.value = lit * (1 - ease(openness * 4));
    uniforms.look.value.set(lookX, lookY);
    light.color.setScalar(0.25 + 0.75 * lit);
    if (!draw) return;

    rig.updateMatrixWorld(true);
    if (hot) {
      v.set(...hot.point).applyMatrix4(nodes[hot.part].matrixWorld);
      lamp.position.set(v.x - 0.25, v.y + 0.35, v.z + 0.75);
    }
    lamp.intensity = Math.max(0, bulb.step(dt)) * 2.2;
    renderer.render(scene, camera);
    drawLines(dt);
  };

  const drawLines = (dt: number) => {
    for (const g of tags) {
      const visible = (g.always || g === hot) && isOpen() && apart.x > 0.6 && (g === hot || decided);
      g.shown.target = visible ? 1 : 0;
      const shown = clamp(calm ? g.shown.target : g.shown.step(dt), 0, 1);
      const opacity = String(shown);
      if (g.el.style.opacity !== opacity) {
        for (const el of [g.el, g.line, g.over, g.dot]) el.style.opacity = opacity;
        g.el.classList.toggle("is-shown", visible);
      }
      if (shown < 0.01) continue;

      // from the dot on the part to the link's underline; white where it crosses a dark part
      const dot = toScreen(new THREE.Vector3(...g.point), nodes[g.part]);
      const end = { x: mix(dot.x, g.x, shown), y: mix(dot.y, g.y, shown) };
      const outlined = (g.white ?? []).map((name) =>
        hull(samples.filter((s) => s.part === name).flatMap(({ mesh, points }) => points.filter((_, i) => i % 6 === 0).map((p) => toScreen(p, mesh)))),
      );
      const enter = Math.min(1, ...outlined.map((o) => entersAt(end, dot, o)));
      const at = { x: mix(end.x, dot.x, enter), y: mix(end.y, dot.y, enter) };
      g.line.setAttribute("points", `${end.x},${end.y} ${at.x},${at.y}`);
      g.over.setAttribute("points", enter < 1 ? `${at.x},${at.y} ${dot.x},${dot.y}` : "");
      g.dot.setAttribute("cx", String(dot.x));
      g.dot.setAttribute("cy", String(dot.y));
    }
  };

  /** Reduced motion: jumps straight to the finished pose and draws it once. */
  const settle = () => {
    apart.x = apart.target;
    apart.v = 0;
    for (const part of parts) {
      part.apart.x = partAt(part, apart.x);
      part.near.x = part.near.target;
      part.apart.v = part.near.v = 0;
    }
    bulb.x = bulb.target;
    tick(1e-4, false);
    yaw.x = yaw.target;
    pitch.x = pitch.target;
    tick(1e-4);
  };

  // ---------------------------------------------------------------- input
  const inHero = (e: PointerEvent | MouseEvent) => {
    const box = root.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  let hotBefore: Tag | null = null; // what was highlighted before this tap
  const follow = (e: PointerEvent) => {
    mouse = inHero(e);
    mouseSeen = time;
    mouseMoved = e.target === canvas;
    const onLink = (e.target as Element).closest?.(".hh-link");
    if (!mouseMoved && !onLink && hot && coolAt === Infinity) coolAt = time + 0.6;
  };
  window.addEventListener("pointermove", follow, { passive: true, signal });
  window.addEventListener(
    "pointerdown",
    (e) => {
      hotBefore = hot;
      follow(e);
    },
    { passive: true, signal },
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      mouseSeen = -9;
      highlight(null);
    },
    { signal },
  );
  canvas.addEventListener(
    "click",
    (e) => {
      const { x, y } = inHero(e);
      const tag = tagUnder(x, y);
      if (!tag) return;
      if (!isOpen()) return setApart(APART);
      const touch = (e as PointerEvent).pointerType === "touch";
      highlight(tag);
      // with a finger there is no pointing first, so the first tap shows where the part leads
      if (!touch || tag.always || hotBefore === tag) tag.el.click();
    },
    { signal },
  );
  range.addEventListener("input", () => setApart(Number(range.value) / 100, true), { signal });
  for (const g of tags) {
    g.el.addEventListener("pointerenter", () => highlight(g), { signal });
    g.el.addEventListener("blur", () => highlight(null), { signal });
    g.el.addEventListener(
      "focus",
      () => {
        if (!isOpen()) setApart(APART);
        highlight(g);
      },
      { signal },
    );
  }

  // ---------------------------------------------------------------- go
  layout();
  const resize = new ResizeObserver(() => {
    layout();
    tick(1e-4);
  });
  [root, options.header, options.text, options.footer].forEach((el) => resize.observe(el));

  let inView = true;
  const view = new IntersectionObserver((entries) => (inView = entries[entries.length - 1].isIntersecting));
  view.observe(root);

  if (calm) {
    time = 5;
    setApart(APART);
  } else {
    let last = 0;
    renderer.setAnimationLoop((now) => {
      const dt = clamp((now - (last || now)) / 1000, 0, 0.05);
      last = now;
      if (inView && !document.hidden) tick(dt);
    });
  }

  return {
    dispose: () => {
      listeners.abort();
      resize.disconnect();
      view.disconnect();
      renderer.setAnimationLoop(null);
      samples.forEach(({ mesh }) => mesh.geometry.dispose());
      Object.values(materials).forEach((m) => m.dispose());
      uniforms.ink.value.dispose();
      scene.environment?.dispose();
      lines.replaceChildren();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
};
