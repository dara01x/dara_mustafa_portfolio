// The helmet: a 3D head whose plates open, and whose parts are the links of the menu.
import * as THREE from "three";
import helmetUrl from "@/assets/helmet/helmet.glb?url";
import { prefersCalm } from "../links";
import { measureArea, type Area } from "./area";
import { Spring, clamp, drift, ease, loadModel, mix, soft, studio } from "./stage";

/** Where each part goes when the helmet opens, how it turns, and its place in the opening order. */
const PARTS: Record<string, { move: [number, number, number]; turn: [number, number]; late: number }> = {
  visor: { move: [0, 0.02, 1.62], turn: [-0.06, 0], late: 0 },
  brow: { move: [0, 0.62, 0.44], turn: [-0.3, 0], late: 0.06 },
  mask: { move: [0, -0.16, 0.86], turn: [0.16, 0], late: 0.1 },
  cheekL: { move: [0.62, -0.16, 0.36], turn: [0, 0.26], late: 0.14 },
  cheekR: { move: [-0.62, -0.16, 0.36], turn: [0, -0.26], late: 0.14 },
  jaw: { move: [0, -0.56, 0.42], turn: [0.24, 0], late: 0.18 },
  crownL: { move: [0.34, 0.62, -0.1], turn: [0.06, 0], late: 0.2 },
  crownR: { move: [-0.34, 0.62, -0.1], turn: [0.06, 0], late: 0.2 },
  earL: { move: [0.86, 0.02, -0.04], turn: [0, 0], late: 0.24 },
  earR: { move: [-0.86, 0.02, -0.04], turn: [0, 0], late: 0.24 },
  rearL: { move: [0.42, 0.16, -0.66], turn: [0, -0.16], late: 0.28 },
  rearR: { move: [-0.42, 0.16, -0.66], turn: [0, 0.16], late: 0.28 },
  earinL: { move: [0.4, 0.01, -0.02], turn: [0, 0], late: 0.3 },
  earinR: { move: [-0.4, 0.01, -0.02], turn: [0, 0], late: 0.3 },
  chip: { move: [0, 0.22, 0.2], turn: [0, 0], late: 0.32 },
  eyes: { move: [0, 0, 0.26], turn: [0, 0], late: 0.34 },
};

/** For each link: the row (top or bottom) and side it stands on, the point its line leads to, and the parts that belong to it. */
const ANCHORS: Record<
  string,
  { row: "top" | "bottom"; side: "left" | "middle" | "right"; part: string; point: [number, number, number]; owns: string[] }
> = {
  projects: { row: "bottom", side: "left", part: "visor", point: [-0.3, 0.1, 0], owns: ["visor", "eyes"] },
  about: { row: "top", side: "left", part: "chip", point: [0, 0, 0], owns: ["chip", "brow", "crownL", "crownR", "core"] },
  experience: { row: "top", side: "right", part: "rearL", point: [0.05, 0.25, 0], owns: ["rearL", "rearR"] },
  skills: { row: "top", side: "middle", part: "earinL", point: [0.05, 0, 0], owns: ["earinL", "earinR"] },
  clients: { row: "bottom", side: "right", part: "earL", point: [0.05, 0, 0], owns: ["earL", "earR"] },
  contact: { row: "bottom", side: "middle", part: "jaw", point: [0.5, -0.02, -0.1], owns: ["jaw", "mask", "cheekL", "cheekR"] },
};

const SPREAD = 0.8; // how far the parts travel
const TURN = { shut: -0.44, open: -0.62 }; // which way the helmet faces
const CLOSE_AT = 0.55; // seconds: it arrives in pieces and closes...
const OPEN_AFTER = 2.7; // ...then opens into the menu

interface HelmetOptions {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  lines: SVGSVGElement;
  bar: HTMLElement;
  text: HTMLElement;
  links: HTMLAnchorElement[];
  onOpenChange: (open: boolean) => void;
}

export interface Helmet {
  toggle: () => void;
  dispose: () => void;
}

/** The small print and stripes on the shell. */
const drawDecals = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  const print = (s: string, x: number, y: number, size: number, weight = 600) => {
    g.font = `${weight} ${size}px 'Instrument Sans', Arial, sans-serif`;
    g.fillText(s, x, y);
  };
  print("DM 01", 236, 606, 38, 700);
  print("FULL-STACK / AI", 237, 626, 13);
  print("DUHOK 36.87 N 42.95 E", 768, 446, 14);
  print("LIFT", 626, 294, 20, 700);
  print("A7", 384, 330, 26, 700);
  g.fillRect(768, 456, 150, 3);
  for (let i = 0, x = 768; i < 26; i++) {
    const w = [2, 4, 1, 3, 6][(i * 7) % 5];
    g.fillRect(x, 467, w, 22);
    x += w + 3;
  }
  const shape = (...points: [number, number][]) => {
    g.beginPath();
    points.forEach(([x, y]) => g.lineTo(x, y));
    g.fill();
  };
  for (let x = 455; x < 560; x += 15) shape([x, 812], [x + 8, 812], [x - 4, 836], [x - 12, 836]);
  shape([600, 268], [616, 296], [584, 296]);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
};

export const createHelmet = async (options: HelmetOptions): Promise<Helmet> => {
  const { root, canvas, lines, bar, text, onOpenChange } = options;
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
  scene.environment = studio(renderer, 0x2c1a14, [
    [-7, 5, 4, 4.5, 6, 7.5],
    [8, 3, 0, 1.8, 9, 15],
    [0, 10, 0, 7, 4, 7],
    [-8, -1, -4, 2, 9, 8, 0xffd9c6],
    [3, 1.5, 9, 0.8, 6, 4.5],
    [0, -9, 2, 9, 5, 1.6, 0xff7a45],
    [0, 3, -10, 9, 2, 8],
  ]);

  const key = new THREE.DirectionalLight(0xfff4ec, 2.3);
  key.position.set(-3.4, 5.4, 4.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 14 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  const rim = new THREE.DirectionalLight(0xffe9dc, 2.2);
  rim.position.set(4, 2, -4);
  const lamp = new THREE.PointLight(0xfff1e6, 0, 2.6, 1.6); // lights the part that is pointed at
  scene.add(key, rim, lamp);

  const [{ root: model, nodes }] = await Promise.all([
    loadModel(helmetUrl),
    document.fonts.load("700 40px 'Instrument Sans'").catch(() => undefined),
  ]);

  // ---------------------------------------------------------------- materials
  const uniforms = { ink: { value: drawDecals() }, on: { value: 0 }, look: { value: new THREE.Vector2() } };
  // headPos: where a point sits on the closed helmet, so that prints and eyes stay on their plate as it moves
  const onHead = { uniforms, vertexHead: "attribute vec3 headPos;varying vec3 vH;", vertexBody: "vH=headPos;" };
  const physical = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  const light = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const materials: Record<string, THREE.Material> = {
    light,
    shell: soft(physical({ color: 0xff5c12, roughness: 0.4, metalness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.28 }), {
      ...onHead,
      head: "varying vec3 vH;uniform sampler2D ink;",
      body: `{
        float side=sign(vH.x);
        vec2 q=vec2(.5-vH.z*.45*side,.5+vH.y*.45);
        float a=texture2D(ink,q).a*smoothstep(.50,.64,vN0.x*side);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.93,.90),a*.92);
      }`,
    }),
    glass: soft(physical({ color: 0x050405, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }), {
      ...onHead,
      head: "varying vec3 vH;uniform float on;uniform vec2 look;",
      body: `{
        vec2 p=vec2(abs(vH.x-look.x*.05)-.285,vH.y-.085+look.y*.04);
        p.y-=p.x*.34;
        vec2 w=abs(vec2(p.x-p.y*.6,p.y))-vec2(.098,.0165);
        float d=length(max(w,0.))+min(max(w.x,w.y),0.);
        totalEmissiveRadiance+=vec3(1.,.93,.88)*(smoothstep(.006,-.006,d)*2.4+.22*exp(-max(d,0.)*16.))*on*step(.1,vH.z);
      }`,
    }),
    dark: soft(physical({ color: 0x24262a, roughness: 0.38, metalness: 0.7 })),
    metal: soft(physical({ color: 0xc9cace, roughness: 0.22, metalness: 1 })),
    lens: soft(physical({ color: 0x07080b, roughness: 0.03, clearcoat: 1, metalness: 0.3 })),
  };

  // ---------------------------------------------------------------- model
  const v = new THREE.Vector3();
  const parts = Object.entries(PARTS)
    .filter(([name]) => nodes[name])
    .map(([name, move]) => ({
      name,
      ...move,
      node: nodes[name],
      home: nodes[name].position.clone(),
      open: new Spring(1.04, 0.95, 0.86),
      near: new Spring(0, 1.5, 0.9),
    }));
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

  const place = (part: (typeof parts)[number], amount: number, lift = 0) => {
    const [x, y, z] = part.move;
    const k = amount * SPREAD;
    part.node.position.set(part.home.x + x * k, part.home.y + y * k + lift, part.home.z + z * k);
    part.node.rotation.set(part.turn[0] * amount, part.turn[1] * amount, 0);
  };

  // ---------------------------------------------------------------- outline and layout
  // The helmet's real outline in both poses, in units of the scale, so that it can be fitted and centred exactly.
  camera.position.set(0, 0, 1.8 / Math.tan((camera.fov * Math.PI) / 360));
  camera.updateMatrixWorld(true);
  const outline = (amount: number, turn: number) => {
    parts.forEach((p) => place(p, amount));
    rig.rotation.set(0.03, turn, 0);
    rig.updateMatrixWorld(true);
    let [x0, x1, y0, y1] = [9, -9, 9, -9];
    for (const { mesh, points } of samples)
      for (const point of points) {
        v.copy(point).applyMatrix4(mesh.matrixWorld).project(camera);
        x0 = Math.min(x0, v.x / 2);
        x1 = Math.max(x1, v.x / 2);
        y0 = Math.min(y0, -v.y / 2);
        y1 = Math.max(y1, -v.y / 2);
      }
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  const SHUT = outline(0, TURN.shut);
  const OPEN = outline(1, TURN.open);

  const svg = (tag: "polyline" | "circle") => lines.appendChild(document.createElementNS("http://www.w3.org/2000/svg", tag));
  const tags = options.links.map((el, order) => {
    const anchor = ANCHORS[el.dataset.id!];
    const line = svg("polyline");
    const dot = svg("circle"); // after its line, so that it is drawn on top
    dot.setAttribute("r", "4");
    return {
      ...anchor,
      el,
      order,
      node: nodes[anchor.part],
      point: new THREE.Vector3(...anchor.point),
      line,
      dot,
      shown: new Spring(0, 1.6, 1),
      x: 0,
      y: 0,
      w: 0,
      h: 0,
    };
  });
  type Tag = (typeof tags)[number];
  const tagAt = (row: Tag["row"], side: Tag["side"]) => tags.find((g) => g.row === row && g.side === side)!;

  let W = 1;
  let H = 1;
  let area: Area;
  const scale = { shut: 1, open: 1, now: 1 };

  const layout = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    area = measureArea(root, bar, text);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;

    // In small spaces the links show only their page name.
    const measureLinks = (small: boolean) => {
      root.classList.toggle("is-small", small);
      tags.forEach((g) => (g.el.style.width = "auto"));
      tags.forEach((g) => {
        g.w = Math.ceil(g.el.getBoundingClientRect().width) + 1;
        g.h = g.el.offsetHeight;
      });
    };
    const rowWidth = () =>
      Math.max(...(["top", "bottom"] as const).map((row) => tags.filter((g) => g.row === row).reduce((sum, g) => sum + g.w, 28)));
    measureLinks(area.h < 330);
    if (rowWidth() > area.w) measureLinks(true);

    const linkHeight = Math.max(...tags.map((g) => g.h));
    scale.open = Math.min((area.w * 0.96) / OPEN.w, (area.h - 2 * linkHeight - 28) / OPEN.h);
    scale.shut = Math.min((area.w * 0.92) / SHUT.w, (area.h * 0.92) / SHUT.h, scale.open * 1.85);

    // One row of links above and one below the open helmet, evenly spaced.
    const half = clamp((OPEN.w * scale.open) / 2, rowWidth() / 2, area.w / 2);
    const away = (OPEN.h * scale.open) / 2 + 14;
    for (const row of ["top", "bottom"] as const) {
      const [left, middle, right] = [tagAt(row, "left"), tagAt(row, "middle"), tagAt(row, "right")];
      left.x = Math.round(area.cx - half);
      right.x = Math.round(area.cx + half - right.w);
      middle.x = Math.round((left.x + left.w + right.x - middle.w) / 2);
      for (const g of [left, middle, right]) {
        g.y = Math.round(area.cy + (row === "top" ? -away : away));
        g.el.style.width = `${g.w}px`;
      }
    }
  };

  /** Glides from the closed size to the open size, always centred in the area. */
  const aim = (k: number) => {
    scale.now = mix(scale.shut, scale.open, k);
    const x = area.cx - mix(SHUT.cx * scale.shut, OPEN.cx * scale.open, k);
    const y = area.cy - mix(SHUT.cy * scale.shut, OPEN.cy * scale.open, k);
    camera.zoom = scale.now / H;
    camera.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H);
  };

  const toScreen = (point: THREE.Vector3, object: THREE.Object3D) => {
    v.copy(point).applyMatrix4(object.matrixWorld).project(camera);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, depth: v.z };
  };

  // ---------------------------------------------------------------- state
  let time = 0;
  let since = 0; // when it last opened or closed
  let open = true;
  let arrived = false; // has closed once
  let decided = false; // has opened by itself once, or the visitor took over
  let openness = 1;
  let hot: Tag | null = null;
  let mouse: { x: number; y: number } | null = null;
  let mouseSeen = -9;
  let mouseMoved = false;
  let lastLook = -1;
  const yaw = new Spring(-0.75, 0.75, 0.82);
  const pitch = new Spring(0.1, 0.75, 0.82);
  const bulb = new Spring(0, 1.8, 1);

  const highlight = (tag: Tag | null) => {
    if (tag === hot) return;
    hot = tag;
    bulb.target = hot ? 1 : 0;
    for (const g of tags) {
      g.el.classList.toggle("is-hot", g === hot);
      g.line.classList.toggle("is-hot", g === hot);
      g.dot.setAttribute("r", g === hot ? "6" : "4");
    }
    if (calm) tick(1e-4);
  };

  const setOpen = (next: boolean) => {
    open = next;
    since = time;
    root.classList.toggle("is-open", open);
    if (!open) highlight(null);
    onOpenChange(open);
  };

  const toggle = () => {
    decided = true;
    setOpen(!open);
    if (calm) settle();
  };

  /** The link whose part is under a point on the canvas: the front-most part, with a little tolerance. */
  const tagUnder = (x: number, y: number): Tag | null => {
    let exact = "";
    let close = "";
    let exactDepth = 9;
    let closeDepth = 9;
    for (const { mesh, part, points } of samples)
      for (const point of points) {
        const p = toScreen(point, mesh);
        const distance = Math.hypot(p.x - x, p.y - y);
        if (distance < 5 && p.depth < exactDepth) [exactDepth, exact] = [p.depth, part];
        if (distance < 14 && p.depth < closeDepth) [closeDepth, close] = [p.depth, part];
      }
    const part = exact || close;
    return tags.find((g) => g.owns.includes(part)) ?? null;
  };

  // ---------------------------------------------------------------- one frame
  const tick = (dt: number, draw = true) => {
    time += dt;
    if (!arrived && time > CLOSE_AT) {
      arrived = true;
      setOpen(false);
    }
    if (!decided && arrived && time - since > OPEN_AFTER) {
      decided = true;
      setOpen(true);
    }
    if (mouse && mouseMoved && time - lastLook > 0.06) {
      mouseMoved = false;
      lastLook = time;
      const under = tagUnder(mouse.x, mouse.y);
      highlight(open ? under : null);
      canvas.style.cursor = under ? "pointer" : "";
    }

    // the head follows the cursor, or looks around by itself
    const watching = mouse && time - mouseSeen < 6;
    const lookX = watching ? clamp((mouse!.x / W) * 2 - 1, -1, 1) : drift(time * 0.6, 2) * 0.35;
    const lookY = watching ? clamp((mouse!.y / H) * 2 - 1, -1, 1) : drift(time * 0.5, 6) * 0.3;
    yaw.target = mix(TURN.shut, TURN.open, openness) + lookX * mix(0.36, 0.13, openness);
    pitch.target = 0.03 + lookY * mix(0.2, 0.11, openness);
    rig.rotation.set(pitch.step(dt), yaw.step(dt), 0);
    tilt.rotation.z = drift(time * 0.7, 4) * 0.012 - yaw.v * 0.02;
    tilt.position.y = drift(time * 0.8, 8) * 0.012;
    aim(ease(Math.max(...parts.map((p) => p.open.x))));
    rig.updateMatrixWorld(true);

    let sum = 0;
    for (const part of parts) {
      if (time - since > part.late * (open ? 1.5 : 1.1)) part.open.target = open ? 1 : 0;
      part.open.hz = open ? 0.62 : 0.95;
      part.open.damping = open ? 0.92 : 0.84;
      const amount = part.open.step(dt);
      sum += clamp(amount, 0, 1);

      let near = 0;
      if (open) {
        if (hot?.owns.includes(part.name)) near = 0.15; // the part being pointed at comes forward
      } else if (watching && !calm && (part.home.z > -0.3 || part.home.x > 0)) {
        const p = toScreen(part.home, tilt); // closed plates lift a little near the cursor
        const dx = (p.x - mouse!.x) / scale.now;
        const dy = (p.y - mouse!.y) / scale.now;
        near = Math.exp(-(dx * dx + dy * dy) * 62) * 0.2;
      }
      part.near.target = near;
      const total = amount + part.near.step(dt);
      place(part, total, open ? drift(time * 0.9, part.late * 30) * 0.012 * total : 0);
    }
    openness = sum / parts.length;

    const lit = ease((time - 1.9) * 1.1);
    uniforms.on.value = lit * (1 - ease(openness * 4));
    uniforms.look.value.set(lookX, lookY);
    light.color.setScalar(0.25 + 0.75 * lit);
    if (!draw) return;

    rig.updateMatrixWorld(true);
    if (hot) {
      v.copy(hot.point).applyMatrix4(hot.node.matrixWorld);
      lamp.position.set(v.x - 0.25, v.y + 0.35, v.z + 0.75);
    }
    lamp.intensity = Math.max(0, bulb.step(dt)) * 16;
    renderer.render(scene, camera);

    for (const g of tags) {
      g.shown.target = open && arrived && time - since > 0.95 + g.order * 0.13 ? 1 : 0;
      const shown = clamp(calm ? g.shown.target : g.shown.step(dt), 0, 1);
      const p = toScreen(g.point, g.node);
      const endX = clamp(p.x, g.x, g.x + g.w);
      const opacity = String(shown);
      g.el.style.opacity = opacity;
      g.el.style.transform = `translate(${g.x}px, ${g.row === "bottom" ? g.y : g.y - g.h}px)`;
      g.line.setAttribute("points", `${p.x},${p.y} ${mix(p.x, endX, shown)},${mix(p.y, g.y, shown)}`);
      g.line.style.opacity = opacity;
      g.dot.setAttribute("cx", String(p.x));
      g.dot.setAttribute("cy", String(p.y));
      g.dot.style.opacity = opacity;
    }
  };

  /** Reduced motion: jumps straight to the finished pose and draws it once. */
  const settle = () => {
    for (const part of parts) {
      part.open.x = part.open.target = open ? 1 : 0;
      part.open.v = 0;
    }
    since = time - 9;
    tick(1e-4, false);
    tick(1e-4, false);
    yaw.x = yaw.target;
    pitch.x = pitch.target;
    tick(1e-4);
  };

  // ---------------------------------------------------------------- input
  const onCanvas = (e: PointerEvent | MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const follow = (e: PointerEvent) => {
    mouse = onCanvas(e);
    mouseSeen = time;
    mouseMoved = e.target === canvas;
    if (!mouseMoved && !(e.target as Element).closest?.(".hh-link")) highlight(null);
  };
  window.addEventListener("pointermove", follow, { passive: true, signal });
  window.addEventListener("pointerdown", follow, { passive: true, signal });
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
      const { x, y } = onCanvas(e);
      const tag = tagUnder(x, y);
      if (!tag) return;
      if (open) tag.el.click();
      else toggle();
    },
    { signal },
  );
  for (const g of tags) {
    g.el.addEventListener("pointerenter", () => highlight(g), { signal });
    g.el.addEventListener("blur", () => highlight(null), { signal });
    g.el.addEventListener(
      "focus",
      () => {
        if (!open) toggle();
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
  [root, text, bar].forEach((el) => resize.observe(el));

  let inView = true;
  const view = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting));
  view.observe(root);

  if (calm) {
    time = 5;
    arrived = decided = true;
    setOpen(true);
    settle();
  } else {
    let last = 0;
    renderer.setAnimationLoop((now) => {
      const dt = clamp((now - (last || now)) / 1000, 0, 0.05);
      last = now;
      if (inView && !document.hidden) tick(dt);
    });
  }

  return {
    toggle,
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
