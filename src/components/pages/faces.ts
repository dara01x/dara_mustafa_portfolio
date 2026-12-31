// The panels of the about page: four close-ups of the robot. The one that is pointed at does something of its own.
import { prefersCalm } from "../hero/links";
import { APART, createBody, partAt, type Body, type Vec3 } from "../hero/helmet/body";
import { Glide, Spring, clamp, drift, mix, turnXYZ } from "../hero/helmet/motion";
import { createFrame } from "../hero/helmet/painter";
import { join, shoot, studio, thrifty } from "./studio";

export interface Pose {
  /** Which way it faces: up and down, left and right. */
  face: [number, number];
  /** 0: shut, 1: the helmet has come apart. */
  open?: number;
  /** Its eyes are off. */
  dark?: boolean;
  /** Turns of the gears per second. */
  gears?: number;
  talks?: boolean;
}
export interface Face extends Pose {
  /** The part, and the point on it, that stays in the middle of the panel. */
  middle: [string, Vec3];
  /** 1: the head is almost as tall as the panel. */
  size: number;
  pointed: Partial<Pose>;
}

const WIDEST = 0.325; // of the row: the panel that is pointed at
const LEAN = 0.16; // how far a panel reaches to the sides because it is slanted, compared with its height
const soft = (x: number) => Math.sin(clamp(x, -1, 1) * Math.PI * 0.5);

/** A robot that knows how to stand, look around and open. */
const createActor = (body: Body, rest: Face, seed: number) => {
  const calm = prefersCalm();
  const frame = createFrame();
  frame.light = 1;
  const parts = body.parts.map((part) => ({ ...part, out: new Spring(0, 3.4 + (part.index % 5) * 0.2, 1.5), near: new Spring(0, 3) }));
  const middle = body.parts.find((part) => part.name === rest.middle[0])!;
  const [shut, wide] = [body.outline(0, 0.1, -0.56), body.outline(APART, 0.1, -0.86)];
  const zoom = [1.84 / shut.h, Math.min(1.8 / wide.w, 1.72 / wide.h)];
  // it looks away until it is first seen, then turns to the visitor
  const yaw = new Spring(rest.face[1] - 0.7, 1.5, 0.92);
  const pitch = new Spring(rest.face[0], 1.5, 0.92);
  const lateYaw = new Spring(rest.face[1] - 1.2, 1.1, 0.85); // the loose parts follow a moment later
  const latePitch = new Spring(rest.face[0], 1.1, 0.85);
  const trunk = new Spring(-0.6, 0.9); // the shoulders turn less than the head
  const [lookX, lookY] = [new Spring(0, 2.6), new Spring(0, 2.6)];
  const [lampX, lampY] = [new Spring(0, 1.6), new Spring(0, 1.6)];
  const talk = new Spring(0, 5);
  const apart = new Glide(0, 2.6);
  const eyes = new Glide(1, 2.6);
  const springs = [yaw, pitch, lateYaw, latePitch, trunk, lookX, lookY, lampX, lampY, talk, apart, eyes, ...parts.flatMap(({ out, near }) => [out, near])];
  let [time, blinkAt, spin, turned] = [seed * 7, seed * 8, 0, 0];

  /** One step. x, y: where the head is in the window. size: its radius. up: how far above the middle of the picture it stands. */
  const step = (dt: number, pose: Pose, x: number, y: number, size: number, up: number) => {
    time += dt;
    const { cursor } = studio;
    lookX.target = calm ? 0 : cursor ? soft((cursor.x - x) / Math.max(420, window.innerWidth * 0.5)) : drift(time * 0.9, 2 + seed) * 0.6;
    lookY.target = calm ? 0 : cursor ? soft((cursor.y - y) / (window.innerHeight * 0.7)) : drift(time * 0.8, 6 + seed) * 0.4;
    lookX.step(dt);
    lookY.step(dt);
    apart.target = pose.open ?? 0;
    const open = clamp(apart.step(dt));
    yaw.target = lateYaw.target = pose.face[1] + lookX.x * mix(0.25, 0.12, open);
    pitch.target = latePitch.target = pose.face[0] + lookY.x * mix(0.145, 0.08, open);
    trunk.target = yaw.target - Math.sin(yaw.target) * 0.42;
    for (const s of [yaw, pitch, lateYaw, latePitch, trunk]) s.step(dt);

    // it breathes, blinks and talks, and its gears turn
    const breath = time * 1.3 + seed;
    const lift = calm ? 0 : Math.sin(breath - 0.9) * 0.013 + drift(time * 0.8, 8 + seed) * 0.009;
    const tilt = calm ? 0 : drift(time * 0.7, 4 + seed) * 0.014 - yaw.v * 0.018;
    spin = mix(spin, pose.gears ?? 0, 1 - Math.exp(-dt * 3));
    turned += spin * dt * Math.PI * 2;
    talk.target = pose.talks ? Math.max(0, Math.sin(time * 14) * (0.5 + 0.5 * drift(time * 6, 3))) : 0;
    talk.step(dt);
    if (time > blinkAt + 0.2) blinkAt = time + 2.4 + Math.random() * 4;
    eyes.target = pose.dark ? 0 : 1;
    frame.eyes = [eyes.step(dt) * (1 + 0.1 * Math.sin(breath - 0.9)), calm ? 1 : 1 - 0.92 * Math.sin(clamp((time - blinkAt) / 0.2) * Math.PI) ** 2];
    frame.look = [lookX.x, lookY.x];

    for (const part of parts) {
      const { name, late, move } = part;
      if (part.still) {
        body.place(frame.matrices, part, 0, name === "body" ? turnXYZ(0, trunk.x, 0) : turnXYZ(pitch.x, yaw.x, tilt));
        continue;
      }
      part.near.target = calm || part.screw || !move.some(Boolean) ? 0 : (0.5 + 0.5 * Math.sin(breath - late * 5)) ** 2 * 0.034 * (1 - open);
      part.out.target = partAt(part, open * APART) + part.near.step(dt);
      const out = part.out.step(dt);
      const loose = clamp(out) * part.loose * 0.9;
      const head = turnXYZ(mix(pitch.x, latePitch.x, loose), mix(yaw.x, lateYaw.x, loose), tilt);
      const float = calm ? 0 : drift(time * 1.1, late * 30 + part.home[0]) * clamp(out) * 1.5;
      const gear = name.startsWith("earin") ? -turned * 1.4 : name.startsWith("ear") ? turned : 0;
      body.place(frame.matrices, part, out, head, float, gear, name === "jaw" ? talk.x * 0.1 : name === "mask" ? talk.x * 0.03 : 0);
      frame.states[part.index * 4] = clamp(out);
    }
    const [ct, st] = [Math.cos(trunk.x), Math.sin(trunk.x)];
    frame.foot.set([ct, 0, -st, 0, 0, 1, 0, 0, st, 0, ct, 0, 0.15 * st, 0, -0.15 + 0.15 * ct, 1]);

    // the lamps move against the cursor, so that their light slides over the paint
    lampX.target = -lookX.x * 0.75;
    lampY.target = lookY.x * 0.4;
    const [ca, sa] = [Math.cos(lampX.step(dt)), Math.sin(lampX.x)];
    const [cb, sb] = [Math.cos(lampY.step(dt)), Math.sin(lampY.x)];
    frame.turn.set([ca, sa * sb, -sa * cb, 0, cb, sb, sa, -ca * sb, ca * cb]);
    const warm = 0.3 * (1 - open * 0.72);
    frame.back = [warm, warm * 0.3, warm * 0.02];

    frame.time = time;
    frame.scale = size * mix(zoom[0], zoom[1], open);
    const at = rest.middle[1].map((d, i) => middle.pivot[i] + d);
    body.project(frame.matrices, middle.index, at[0], at[1], at[2]);
    frame.shift = [-body.seen[0] * 0.8 * frame.scale, -body.seen[1] * 0.8 * frame.scale - up - lift * size]; // 0.8: it may still move a little
  };
  return { frame, step, jump: () => springs.forEach((s) => s.jump()) };
};

/** Fills the panels in this box, each of which contains a canvas. */
export const playFaces = (box: HTMLElement, panels: HTMLElement[], faces: Face[]) => {
  const canHover = window.matchMedia("(hover: hover)").matches;
  const views = panels.map((el, i) => {
    const canvas = el.querySelector("canvas")!;
    return { el, canvas, g: canvas.getContext("2d")!, face: faces[i], size: 1, waited: 0, empty: true };
  });
  type FaceView = (typeof views)[number];
  let actors: ReturnType<typeof createActor>[] = [];
  let side = 1; // of each picture, in CSS pixels
  let density = 1;
  let up = 0;
  let sink: [number, number] = [0, 1]; // between these heights the robot fades out, behind the text
  let stacked = false; // on phones: one below the other
  let turn = 0;

  const layout = () => {
    const { painter, quality } = studio;
    if (!painter) return;
    if (!actors.length) {
      const body = createBody(painter.parts);
      actors = faces.map((face, i) => createActor(body, face, i + 1));
    }
    const [first, second, third] = panels;
    const tall = first.clientHeight;
    const row = first.offsetTop === third.offsetTop;
    stacked = first.offsetTop !== second.offsetTop;
    side = Math.ceil(Math.max(tall, (row ? box.clientWidth * WIDEST : first.clientWidth) + tall * LEAN));
    up = tall * (row ? 0.1 : 0.02);
    sink = [side / 2 - tall * 0.05, side / 2 + tall * 0.29];
    density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(thrifty() ? 2.4e5 : 1.6e6) / side) * quality;
    for (const view of views) {
      view.size = Math.min(tall * 0.42, side * 0.4) * view.face.size;
      view.canvas.style.width = view.canvas.style.height = `${side}px`;
    }
  };
  const paint = (view: FaceView, dt: number, pointed: boolean) => {
    const { canvas, g, face, size } = view;
    const { left, top } = canvas.getBoundingClientRect();
    const actor = actors[views.indexOf(view)];
    const pose = pointed ? { ...face, ...face.pointed } : face;
    actor.step(dt, pose, left + side / 2, top + side / 2 - up, size, up);
    if (prefersCalm()) {
      actor.jump();
      actor.step(0, pose, 0, 0, size, up);
    }
    const [picture] = shoot(actor.frame, side, density, sink);
    const pixels = Math.round(side * density);
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels; // only now, so that it is never empty
    else g.clearRect(0, 0, pixels, pixels);
    g.drawImage(picture, 0, 0, pixels, pixels, 0, 0, pixels, pixels);
    view.empty = false;
    view.waited = 0;
  };
  const draw = (dt: number) => {
    if (!actors.length) return false;
    turn++;
    const tall = window.innerHeight;
    const visible = views.filter(({ el }) => {
      const { top, bottom } = el.getBoundingClientRect();
      return bottom > 0 && top < tall;
    });
    // without a cursor, the one in the middle of the window
    const inMiddle = ({ el }: FaceView) => Math.abs(el.getBoundingClientRect().top + el.clientHeight / 2 - tall / 2) < el.clientHeight / 2;
    const pointed = !canHover && stacked ? visible.find(inMiddle) : visible.find(({ el }) => el.matches(":hover"));
    // without a graphics card only one of them is drawn in each frame: every other time the one that is pointed at
    const next = pointed && turn % 2 ? pointed : visible[(pointed ? turn >> 1 : turn) % visible.length];
    const first = views.find((view) => view.empty && !visible.includes(view)); // ahead of time, one in each frame
    for (const view of views) {
      view.waited = Math.min(view.waited + dt, 0.25);
      const now = visible.includes(view);
      if (view === first || (now && (view.empty || !thrifty() || view === next))) paint(view, view.waited, view === pointed);
    }
    return views.some((view) => view.empty);
  };
  const still = () => {
    if (actors.length) for (const view of views) paint(view, 0, false);
  };
  return join({ box, layout, draw, still });
};
