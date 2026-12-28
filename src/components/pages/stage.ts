// The pages below the hero: each one opens with a part of the robot, floating in a dial of its own.
// One hidden 3D canvas draws the parts for all of them, so there is only one model to load and to keep in memory.
import { prefersCalm } from "../hero/links";
import { Glide, Spring, clamp, drift, ease, mix, times, turnXYZ, type Turn } from "../hero/helmet/motion";
import { measure } from "../hero/helmet/look";
import { DISTANCE, createFrame, createPainter, type Painter, type Place } from "../hero/helmet/painter";

type Vec3 = [number, number, number];

/** How a page shows one part of the robot. */
export interface Piece {
  /** Moved from its place in the robot, and turned around its own middle. */
  at?: Vec3;
  turn?: Vec3;
  /** 1: as large as on the robot. */
  grow?: number;
  /** Where it comes from while the page scrolls in. */
  away?: Vec3;
  /** Turns around its own axis as the page scrolls: this many radians per window height, and a little by itself. */
  roll?: number;
  /** Drops by this much when the visitor types. */
  talk?: number;
}

export interface Show {
  pieces: Record<string, Piece>;
  /** Which way it faces: up and down, left and right. */
  face: [number, number];
  /** How far it turns while it scrolls through the window. */
  swing?: number;
  /** Its size: 1 fills the dial. */
  fit: number;
  /** Moves it inside the dial, in parts of the radius. */
  shift?: [number, number];
  /** How many ticks the dial has, and which ones are long (0 to 1). No ticks: no dial. */
  ticks: number;
  long: (i: number) => number;
  /** The dial compared with the space it gets. */
  size?: number;
  eyes?: boolean;
}

export interface Player {
  /** Moves the orange arc: where it starts and how long it is, in turns. Without this it follows the scrolling. */
  point: (from: number, length: number) => void;
  talk: () => void;
  dispose: () => void;
}

const FULL = Math.PI * 2;
const NECK_END = -1.05;
const REACH = 1.34; // the drawing of the part is this much larger than the dial

interface View {
  box: HTMLElement;
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  show: Show;
  calls: { el: HTMLElement; part: string; point: Vec3; x: number; y: number }[];
  seen: boolean;
  size: { w: number; h: number; pixels: number; x: number; y: number; r: number };
  fit: { scale: number; x: number; y: number };
  colors: Record<"tick" | "hand" | "hair" | "line" | "shade", string>;
  pass: Glide;
  lookX: Spring;
  lookY: Spring;
  start: Glide;
  length: Glide;
  pointed: boolean;
  talk: Spring;
  talkUntil: number;
  arrived: boolean;
}

const views = new Set<View>();
let painter: Painter | null = null;
let loading: Promise<void> | null = null;
let gl: HTMLCanvasElement;
let side = 0; // of the 3D canvas, in CSS pixels
let density = 1;
let quality = 1;
let time = 0;
let request = 0;
let last = 0;
let cursor: { x: number; y: number } | null = null;

const frame = createFrame();
frame.light = 1;
/** Where the robot stands on the hidden canvas: always in its middle. */
const AWAY: [number, number] = [1e5, 2e5];
const stand: Place = { w: 1, h: 1, x: 0, y: 0, r: 1, half: 1, shade: AWAY, sink: AWAY };

/** Puts the parts of a page in their places; the others go far away. `apart`: 0 in place, 1 on their way in. */
const pose = (show: Show, head: Turn, apart: number, roll: number, talk: number, float: boolean) => {
  const m = frame.matrices;
  for (const { name, pivot, id } of painter!.parts) {
    const o = id * 16;
    const piece = show.pieces[name];
    if (!piece) {
      m.fill(0, o, o + 16);
      m[o + 12] = m[o + 13] = m[o + 14] = 1e4;
      m[o + 15] = 1;
      if (name === "neck") frame.foot.set(m.subarray(o, o + 16));
      continue;
    }
    const { wide, tall, size, lean } = measure(name);
    const { at = [0, 0, 0], away = [0, 0, 0], turn = [0, 0, 0], grow = 1 } = piece;
    const hover = float ? drift(time * 1.1, id * 3.1) : 0;
    const x = pivot[0] * wide + at[0] + away[0] * apart;
    const y = pivot[1] * tall + at[1] + away[1] * apart - (piece.talk ?? 0) * talk + hover * 0.012;
    const z = pivot[2] + at[2] + away[2] * apart;
    let r = times(head, turnXYZ(turn[0] + (piece.talk ?? 0) * talk * 0.9 - lean, turn[1], turn[2]));
    if (piece.roll) r = times(r, turnXYZ(piece.roll * roll, 0, 0));
    for (let row = 0; row < 3; row++) {
      const [a, b, c] = [r[row * 3] * size * grow * wide, r[row * 3 + 1] * size * grow * tall, r[row * 3 + 2] * size * grow];
      m[o + row] = a;
      m[o + 4 + row] = b;
      m[o + 8 + row] = c;
      m[o + 12 + row] = head[row * 3] * x + head[row * 3 + 1] * y + head[row * 3 + 2] * z - (a * pivot[0] + b * pivot[1] + c * pivot[2]);
    }
    m[o + 15] = 1;
    frame.states[id * 4] = 1;
    if (name === "neck") frame.foot.set(m.subarray(o, o + 16)); // straight
  }
};
const seen = [0, 0];
const project = (id: number, x: number, y: number, z: number) => {
  const m = frame.matrices;
  const o = id * 16;
  const k = DISTANCE / (DISTANCE - (m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]));
  seen[0] = (m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]) * k;
  seen[1] = -(m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]) * k;
};

/** Without a graphics card movement needs fewer pixels; a still picture does not. */
const thrifty = () => !!painter?.slow && !prefersCalm();

const layout = (view: View) => {
  const { box, canvas, show, size } = view;
  size.w = box.clientWidth;
  size.h = box.clientHeight;
  const spot = box.querySelector<HTMLElement>("[data-dial]") ?? box;
  size.x = spot === box ? size.w / 2 : spot.offsetLeft + spot.offsetWidth / 2;
  size.y = spot === box ? size.h / 2 : spot.offsetTop + spot.offsetHeight / 2;
  size.r = (Math.min(spot.offsetWidth, spot.offsetHeight) / 2 / 1.12) * (show.size ?? 1);
  size.pixels = Math.min(window.devicePixelRatio || 1, 2, 2400 / Math.max(size.w, size.h)) * (thrifty() ? 0.8 : 1);
  canvas.width = Math.round(size.w * size.pixels);
  canvas.height = Math.round(size.h * size.pixels);
  box.style.setProperty("--r", `${size.r}px`);
  const style = getComputedStyle(box);
  for (const name of Object.keys(view.colors) as (keyof View["colors"])[]) view.colors[name] = style.getPropertyValue(`--${name}`).trim();
  const from = box.getBoundingClientRect();
  view.calls = [...box.querySelectorAll<HTMLElement>("[data-point]")].flatMap((el) => {
    if (getComputedStyle(el).position !== "absolute") return [];
    const [part, ...point] = el.dataset.point!.split(" ");
    const at = el.getBoundingClientRect();
    const left = at.left + at.width / 2 < from.left + size.x;
    return [{ el, part, point: point.map(Number) as Vec3, x: (left ? at.right : at.left) - from.left, y: at.bottom - from.top - 0.8 }];
  });
  if (!painter) return;

  // the part in its place, measured so that it is exactly as large as wanted, and centred
  pose(show, turnXYZ(show.face[0], show.face[1], 0), 0, 0, 0, false);
  let [x0, x1, y0, y1] = [9, -9, 9, -9];
  for (const { name, points, id } of painter.parts) {
    if (!show.pieces[name]) continue;
    for (let i = 0; i < points.length; i += 3) {
      if (name === "neck" && points[i + 1] < NECK_END) continue; // it fades out from there
      project(id, points[i], points[i + 1], points[i + 2]);
      x0 = Math.min(x0, seen[0]);
      x1 = Math.max(x1, seen[0]);
      y0 = Math.min(y0, seen[1]);
      y1 = Math.max(y1, seen[1]);
    }
  }
  const scale = ((size.r * 2) / Math.max(x1 - x0, y1 - y0)) * show.fit;
  view.fit = { scale, x: (-(x0 + x1) / 2) * scale + (show.shift?.[0] ?? 0) * size.r, y: (-(y0 + y1) / 2) * scale + (show.shift?.[1] ?? 0) * size.r };

  let wanted = 1;
  for (const v of views) wanted = Math.max(wanted, Math.ceil(v.size.r * 2 * REACH * Math.max(1, v.show.fit)));
  const pixels = Math.min(window.devicePixelRatio || 1, 2, 1700 / wanted) * quality * (thrifty() ? 0.6 : 1);
  if (wanted !== side || pixels !== density) {
    side = wanted;
    density = pixels;
    painter.resize(Object.assign(stand, { w: side, h: side, x: side / 2, y: side / 2, half: side / 2, sink: AWAY }), density);
  }
};

const draw = (view: View, dt: number, calm: boolean) => {
  const { g, size, show, colors, fit } = view;
  const { x, y, r } = size;
  const box = view.box.getBoundingClientRect();
  const tall = window.innerHeight;
  const pass = calm ? 0 : clamp((box.top + y - tall / 2) / tall, -1.2, 1.2); // 1: one window below the middle
  view.pass.target = pass;
  if (!view.arrived) {
    view.arrived = true;
    view.pass.jump();
  }
  const p = view.pass.step(dt);
  const reach = Math.max(window.innerWidth, 900) * 0.55;
  view.lookX.target = cursor ? Math.sin(clamp((cursor.x - box.left - x) / reach, -1, 1) * 1.57) : drift(time * 0.9, x) * 0.5;
  if (view.box.classList.contains("is-mirrored")) view.lookX.target *= -1;
  view.lookY.target = cursor ? Math.sin(clamp((cursor.y - box.top - y) / reach, -1, 1) * 1.57) : drift(time * 0.8, y) * 0.35;
  const lookX = view.lookX.step(dt);
  const lookY = view.lookY.step(dt);
  view.talk.target = time < view.talkUntil ? 0.5 + 0.5 * Math.sin(time * 15) : 0;
  const talk = view.talk.step(dt);

  g.setTransform(size.pixels, 0, 0, size.pixels, 0, 0);
  g.clearRect(0, 0, size.w, size.h);
  const lift = calm ? 0 : Math.sin(time * 1.2) * 0.014 * r;

  // ---- the dial
  if (show.ticks) {
    if (!view.pointed) {
      view.start.target = 0.02 - p * 0.42;
      view.length.target = 0.2;
    }
    const start = view.start.step(dt) * FULL;
    const length = view.length.step(dt) * FULL;
    const middle = start + length / 2;
    const spin = view.pointed ? 0 : -p * 0.6 + (calm ? 0 : time * 0.02);
    g.beginPath();
    for (let i = 0; i < show.ticks; i++) {
      const a = (i / show.ticks) * FULL + spin;
      const away = Math.abs(((((a - middle) % FULL) + FULL * 1.5) % FULL) - Math.PI);
      const grow = 1 - ease((away - length / 2 + 0.12) / 0.3);
      const inner = r * (0.985 - mix(0.031, 0.1, show.long(i)) - grow * 0.03);
      const half = 0.7 + grow * 0.35;
      const [s, c] = [Math.sin(a), -Math.cos(a)];
      const outer = r * 0.985;
      g.moveTo(x + s * inner - c * half, y + c * inner + s * half);
      g.lineTo(x + s * outer - c * half, y + c * outer + s * half);
      g.lineTo(x + s * outer + c * half, y + c * outer - s * half);
      g.lineTo(x + s * inner + c * half, y + c * inner - s * half);
    }
    g.fillStyle = colors.tick;
    g.fill();
    g.beginPath();
    for (const [s, c] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      g.moveTo(x + s * r * 0.985, y + c * r * 0.985);
      g.lineTo(x + s * r * 1.1, y + c * r * 1.1);
    }
    g.lineWidth = 1.4;
    g.strokeStyle = colors.hair;
    g.stroke();
    g.beginPath();
    g.arc(x, y, r, start - Math.PI / 2, start + length - Math.PI / 2);
    g.lineCap = "round";
    g.lineWidth = Math.max(3.5, r * 0.026);
    g.strokeStyle = colors.hand;
    g.stroke();
  }
  // ---- the shadow on the ground
  if (+colors.shade && !show.pieces.neck) {
    g.save();
    g.translate(x, y + r * 0.9);
    g.scale(r * 0.66, r * 0.12);
    const soft = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    const strength = +colors.shade * (1 + lift / r * 8);
    for (const [at, a] of [[0, 1], [0.35, 0.6], [0.7, 0.16], [1, 0]]) soft.addColorStop(at, `rgb(40 28 20 / ${a * strength})`);
    g.fillStyle = soft;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  if (!painter) return;

  // ---- the part
  const swing = show.swing ?? 0.7;
  const head = turnXYZ(show.face[0] + lookY * 0.16 + p * 0.25, show.face[1] + lookX * 0.3 - p * swing, drift(time * 0.7, x) * 0.015);
  const apart = ease((Math.abs(p) - 0.12) / 0.75);
  pose(show, head, apart, p * FULL + (calm ? 0 : time * 0.12), talk, !calm);
  frame.scale = fit.scale;
  frame.shift[0] = fit.x;
  frame.shift[1] = fit.y - lift;
  frame.look[0] = lookX * 1.6;
  frame.look[1] = lookY * 1.4;
  const blink = (time % 4.7) / 0.2;
  frame.eyes[0] = show.eyes ? 1 : 0;
  frame.eyes[1] = blink < 1 && !calm ? 1 - 0.92 * Math.sin(blink * Math.PI) ** 2 : 1;
  frame.time = time;
  stand.sink = show.pieces.neck ? [side / 2 + r * 0.56, side / 2 + r * 0.94] : AWAY;
  painter.draw(frame);
  const part = Math.min(side, r * 2 * REACH * Math.max(1, show.fit));
  const cut = ((side - part) / 2) * (gl.width / side);
  const real = part * (gl.width / side);
  g.drawImage(gl, cut, cut, real, real, x - part / 2, y - part / 2, part, part);

  // ---- the lines to the labels
  if (!view.calls.length) return;
  for (const call of view.calls) {
    const { pivot, id } = painter.parts.find((q) => q.name === call.part)!;
    project(id, pivot[0] + call.point[0], pivot[1] + call.point[1], pivot[2] + call.point[2]);
    const [ax, ay] = [x + seen[0] * fit.scale + frame.shift[0], y + seen[1] * fit.scale + frame.shift[1]];
    g.beginPath();
    g.moveTo(call.x, call.y);
    g.lineTo(ax, ay);
    g.lineWidth = 1.6;
    g.strokeStyle = colors.line;
    g.stroke();
    g.beginPath();
    g.arc(ax, ay, Math.max(4, r * 0.018), 0, FULL);
    g.fillStyle = "#fff";
    g.fill();
    g.stroke();
  }
};

let late = 0;
const loop = (now: number) => {
  request = requestAnimationFrame(loop);
  const gap = Math.min(now - (last || now), 100);
  last = now;
  time += gap / 1000;
  // too slow for smooth movement: fewer pixels
  late = mix(late, gap > 22 ? 1 : 0, 0.03);
  if (late > 0.5 && quality > 0.5) {
    quality *= 0.8;
    late = 0;
    views.forEach(layout);
  }
  for (const view of views) if (view.seen) draw(view, gap / 1000, false);
};
const wake = () => {
  const busy = [...views].some((v) => v.seen);
  if (busy && !request && !prefersCalm()) {
    last = 0;
    request = requestAnimationFrame(loop);
  } else if (!busy) {
    cancelAnimationFrame(request);
    request = 0;
  }
};
const still = (view: View) => {
  if (!prefersCalm()) return;
  for (const s of [view.pass, view.lookX, view.lookY, view.start, view.length]) s.jump();
  draw(view, 0, true);
};

const load = () =>
  (loading ??= (async () => {
    gl = document.createElement("canvas");
    painter = await createPainter(gl);
    for (const view of views) {
      layout(view);
      // the first drawing is the slowest one: better now than when the page scrolls into view
      if (prefersCalm()) still(view);
      else draw(view, 0, false);
    }
  })().catch((error) => console.warn("No 3D here.", error)));

const onMove = (e: PointerEvent) => {
  if (e.pointerType !== "touch") cursor = { x: e.clientX, y: e.clientY };
};
const onLeave = () => (cursor = null);

/** Shows parts of the robot in a box that contains a canvas. */
export const play = (box: HTMLElement, canvas: HTMLCanvasElement, show: Show): Player => {
  const view: View = {
    box,
    canvas,
    show,
    g: canvas.getContext("2d")!,
    calls: [],
    seen: false,
    size: { w: 1, h: 1, pixels: 1, x: 0, y: 0, r: 1 },
    fit: { scale: 1, x: 0, y: 0 },
    colors: { tick: "", hand: "", hair: "", line: "", shade: "" },
    pass: new Glide(1, 2.2),
    lookX: new Spring(0, 1.5),
    lookY: new Spring(0, 1.5),
    start: new Glide(0, 1.7),
    length: new Glide(0.05, 1.7),
    pointed: false,
    talk: new Spring(0, 5),
    talkUntil: 0,
    arrived: false,
  };
  if (!views.size) {
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }
  views.add(view);
  const resize = new ResizeObserver(() => {
    layout(view);
    if (prefersCalm()) still(view);
    else if (view.seen) draw(view, 0, false);
  });
  resize.observe(box);
  const near = new IntersectionObserver(
    (entries) => {
      if (entries[entries.length - 1].isIntersecting) load();
    },
    { rootMargin: "150% 0px" },
  );
  near.observe(box);
  const watch = new IntersectionObserver((entries) => {
    view.seen = entries[entries.length - 1].isIntersecting;
    wake();
  }, { rootMargin: "-2px" });
  watch.observe(box);
  return {
    point: (from, length) => {
      view.pointed = true;
      view.start.target = from;
      view.length.target = length;
      still(view);
    },
    talk: () => {
      view.talkUntil = time + 0.4;
    },
    dispose: () => {
      views.delete(view);
      resize.disconnect();
      near.disconnect();
      watch.disconnect();
      if (!views.size) {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      }
      wake();
    },
  };
};
