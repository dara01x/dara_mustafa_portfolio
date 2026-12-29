// How the robot moves: its head follows the cursor, comes apart as soon as it is pointed at, and its parts are the links.
import { prefersCalm } from "../links";
import { createClock } from "./clock";
import { measureDial, type Dial, type Spot } from "./dial";
import { Glide, Spring, clamp, drift, ease, mix, times, turnUpTo, turnXYZ, type Turn } from "./motion";
import { DISTANCE, MAX_LINES, createFrame, createPainter, type Place } from "./painter";
import { measure } from "./look";
import type { Box, Weather } from "./rain";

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
  earL: { move: [0.82, 0, -0.04], late: 0.2 },
  earR: { move: [-0.82, 0, -0.04], late: 0.2 },
  rearL: { move: [0.3, 0.11, -0.47], turn: [0, -0.13], late: 0.22 },
  rearR: { move: [-0.3, 0.11, -0.47], turn: [0, 0.13], late: 0.22 },
  earinL: { move: [0.41, 0, -0.02], late: 0.25 },
  earinR: { move: [-0.41, 0, -0.02], late: 0.25 },
  chip: { move: [0, 0.17, 0.17], late: 0.27 },
  eyes: { move: [0, 0, 0.2], late: 0.3 },
  top: { move: [0, 0.6, -0.12], turn: [-0.05, 0], late: 0.02 },
  sideL: { move: [0.62, 0.26, -0.26], turn: [0, -0.1], late: 0.04 },
  sideR: { move: [-0.62, 0.26, -0.26], turn: [0, 0.1], late: 0.04 },
};
/** These stay on the shoulders, whatever the head does. */
const STILL = ["neck", "body"];
const STAGGER = 0.6; // how much they wait for each other: 0 = they all move together

/** The part and the point on it where each link's line ends, and all the parts that belong to the link. */
const LINKS: Record<string, { part: string; point: Vec3; owns: string[] }> = {
  about: { part: "brow", point: [0.16, 0.12, 0.2], owns: ["brow", "crownL", "crownR", "chip", "core", "top"] },
  projects: { part: "visor", point: [0.3, 0, 0.22], owns: ["visor", "eyes"] },
  contact: { part: "jaw", point: [0.1, -0.1, 0.36], owns: ["jaw", "mask", "cheekL", "cheekR", "neck"] },
  experience: { part: "rearL", point: [0.1, 0.2, 0], owns: ["rearL", "rearR"] },
  clients: { part: "earL", point: [0.12, 0.1, -0.3], owns: ["earL", "earR", "sideL", "sideR"] },
  skills: { part: "earinL", point: [0.02, -0.16, 0.1], owns: ["earinL", "earinR"] },
};

const RISE = { tall: 1.84, up: 0.08 }; // shut, the head is almost as tall as the dial, and stands a little above its middle
const SPREAD = 0.8; // how far the parts travel
const TURN = { shut: -0.56, open: -0.86 }; // which way the helmet faces
const PITCH = 0.1;
const APART = 0.88; // how far apart it comes by itself
/** Follows the cursor less and less the further away it is. */
const soft = (x: number) => Math.sin(clamp(x, -1, 1) * Math.PI * 0.5);
const SWIRL = 0.55; // the parts leave on a curve

interface HelmetOptions {
  root: HTMLElement;
  header: HTMLElement;
  name: HTMLElement;
  footer: HTMLElement;
  /** As large as the hero. */
  canvas: HTMLCanvasElement;
  links: HTMLAnchorElement[];
  /** The graphics card gave up. */
  onLost: () => void;
}

export interface Helmet {
  dispose: () => void;
}

/** Behind the robot: how strong the code is, and the space it leaves around the head, in radii. */
const RAIN = { strength: 0.7, clear: 1.5 / 1.16 };

export const createHelmet = async (options: HelmetOptions): Promise<Helmet> => {
  const { root, canvas } = options;
  const calm = prefersCalm();
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const listeners = new AbortController();
  const { signal } = listeners;
  const paper = getComputedStyle(root).getPropertyValue("--paper").trim();
  const painter = await createPainter(canvas, paper);

  // ---------------------------------------------------------------- parts
  const parts = painter.parts.map(({ name, pivot, points, id: index }) => {
    const part = PARTS[name] ?? { move: [0, 0, 0] as Vec3, late: 0 };
    const reach = Math.hypot(...part.move);
    return {
      ...part,
      name,
      index,
      pivot,
      points,
      home: part.screw?.at ?? pivot,
      ...measure(name),
      still: STILL.includes(name),
      base: part.screw && turnUpTo(part.screw.head),
      loose: clamp(reach / 0.8) * (part.screw ? 1.4 : 1), // the further out, the later it follows the head
      apart: new Spring(calm ? 1 : 3.6 + (index % 5) * 0.5, 1.5), // it flies in from far away
      near: new Spring(0, 4),
      fade: new Spring(0, 4),
      glow: new Spring(0, 5),
    };
  });
  type HelmetPart = (typeof parts)[number];
  const tags = options.links.map((el, order) => ({
    ...LINKS[el.dataset.id!],
    el,
    order,
    at: parts.find((p) => p.name === LINKS[el.dataset.id!].part)!,
    shown: new Spring(0, 3.4),
    hot: new Spring(0, 5),
    spot: undefined as Spot | undefined,
  }));
  type Tag = (typeof tags)[number];

  const clock = createClock();
  const frame = createFrame();
  Object.assign(frame, { heights: clock.heights, hand: clock.hand });

  /** Puts a part in its place: `amount` out of the helmet, on a head that faces `head`. */
  const place = (part: HelmetPart, amount: number, head: Turn, float = 0) => {
    const { move, turn, screw, pivot, home, index, size, lean, wide, tall } = part;
    const m = frame.matrices;
    const swirl = move[0] < 0 ? -SWIRL * (1 - amount) : SWIRL * (1 - amount);
    const [cos, sin, k] = [Math.cos(swirl), Math.sin(swirl), amount * SPREAD];
    const x = home[0] * wide + (move[0] * cos + move[2] * sin) * k;
    const y = home[1] * tall + move[1] * k + float * 0.018;
    const z = home[2] + (move[2] * cos - move[0] * sin) * k;
    let r = head;
    if (screw) r = times(times(head, part.base!), turnXYZ(0, amount * screw.turns * Math.PI * 2, 0));
    else if (turn || float || lean) r = times(head, turnXYZ((turn?.[0] ?? 0) * amount + float * 0.02 - lean, (turn?.[1] ?? 0) * amount, float * 0.02));
    const o = index * 16;
    const hidden = screw && amount < 0.05 ? 1e4 : 0; // inside the shut helmet
    for (let row = 0; row < 3; row++) {
      const [a, b, c] = [r[row * 3] * size * wide, r[row * 3 + 1] * size * tall, r[row * 3 + 2] * size];
      m[o + row] = a;
      m[o + 4 + row] = b;
      m[o + 8 + row] = c;
      m[o + 12 + row] =
        head[row * 3] * x + head[row * 3 + 1] * y + head[row * 3 + 2] * z - (a * pivot[0] + b * pivot[1] + c * pivot[2]) + hidden;
    }
    m[o + 15] = 1;
    frame.states[index * 4] = amount;
  };
  /** How far a part is out when the helmet is apart by k: the outside leaves first and returns last, all without a jolt. */
  const partAt = (part: { late: number }, k: number) => {
    const wait = part.late * STAGGER;
    const u = clamp((k / APART - wait) / (1 - wait));
    return u * u * (3 - 2 * u);
  };

  /** Where a point of a part is on the screen: x, y in units of the scale, and how close it is. */
  const seen = [0, 0, 0];
  const project = (index: number, x: number, y: number, z: number) => {
    const m = frame.matrices;
    const o = index * 16;
    seen[2] = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14];
    const k = DISTANCE / (DISTANCE - seen[2]);
    seen[0] = (m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]) * k;
    seen[1] = -(m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]) * k;
  };

  // ---------------------------------------------------------------- outline and layout
  // The helmet's real outline when shut and when apart, so that it can be fitted and centred exactly.
  const outline = (k: number, turn: number) => {
    const head = turnXYZ(PITCH, turn, 0);
    let [x0, x1, y0, y1] = [9, -9, 9, -9];
    for (const part of parts) {
      place(part, partAt(part, k), head);
      if (part.screw || part.still) continue;
      for (let i = 0; i < part.points.length; i += 3) {
        project(part.index, part.points[i], part.points[i + 1], part.points[i + 2]);
        x0 = Math.min(x0, seen[0]);
        x1 = Math.max(x1, seen[0]);
        y0 = Math.min(y0, seen[1]);
        y1 = Math.max(y1, seen[1]);
      }
    }
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  const SHUT = outline(0, TURN.shut);
  const OPEN = outline(APART, TURN.open);

  let dial: Dial = { x: 0, y: 0, r: 1 };
  const scale = { shut: 1, open: 1 };
  let quality = 1; // goes down on slow computers
  const view = { w: 1, h: 1 }; // the size of the hero

  // The rain leaves this much space around the helmet: to the sides and up, when shut and when open
  const space = { shut: [1, 1], open: [1, 1] };
  let raining = true; // false on computers that cannot keep up
  const weather: Weather = { time: 0, fall: 60, strength: 0, helmet: [0, 0, 1, 1], ring: [0, 0], open: 0, sway: [0, 0], cursor: [0, 0, 0] };
  /** The text that the rain keeps away from. */
  const textBoxes = () => {
    const words = document.createRange();
    const from = root.getBoundingClientRect();
    const { header, name, footer } = options;
    return [...header.children, name, ...footer.querySelectorAll(":scope > :not(nav)")].flatMap((el): Box[] => {
      const { top, bottom, height } = el.getBoundingClientRect();
      if (!height) return [];
      words.selectNodeContents(el);
      const { left, right } = words.getBoundingClientRect();
      return [[left - from.left, top - from.top, right - from.left, bottom - from.top]];
    });
  };
  const linkBoxes = () =>
    tags.flatMap(({ spot, el }): Box[] => {
      if (!spot) return [];
      const left = spot.side < 0 ? spot.x - el.offsetWidth : spot.x;
      return [[left, spot.y - el.offsetHeight, left + el.offsetWidth, spot.y]];
    });
  const spot: Place = { w: 1, h: 1, x: 0, y: 0, r: 1, half: 1, shade: [0, 1], sink: [0, 1] };
  /** How far the shoulders reach to the sides, in units of the model. */
  const broad = Math.max(...parts.filter((p) => p.name === "body").map((p) => p.points.reduce((most, x, i) => (i % 3 ? most : Math.max(most, Math.abs(x))), 0) * p.size), 1);
  /** ...and the shoulders, which are half in the haze. */
  const shoulders = (): Box => {
    const wide = broad * scale.shut;
    return [dial.x - wide, spot.shade[0], dial.x + wide, spot.sink[1]];
  };
  const sharpen = () => {
    const { w, h } = view;
    const pixels = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((painter.slow ? 4.4e5 : 3.6e6) / (w * h))) * quality;
    painter.resize(spot, pixels);
    painter.rain?.resize(w, h, pixels, [...textBoxes(), shoulders()], linkBoxes());
    const words = textBoxes().slice(options.header.children.length); // all but the corners at the top
    const edge = (k: number, pick: (...x: number[]) => number) => pick(...words.map((b) => b[k]));
    painter.brush?.resize(w, h, pixels, [dial.x, dial.y, dial.r], [edge(0, Math.min), edge(1, Math.min), edge(2, Math.max), edge(3, Math.max)], linkBoxes());
  };
  const layout = () => {
    const found = measureDial(options);
    dial = found.dial;
    [view.w, view.h] = [root.clientWidth, root.clientHeight];
    for (const g of tags) g.spot = found.spots.get(g.el.dataset.id!);
    scale.open = Math.min((dial.r * 1.8) / OPEN.w, (dial.r * 1.72) / OPEN.h);
    scale.shut = Math.min((dial.r * RISE.tall) / SHUT.h, (dial.r * 1.8) / SHUT.w, scale.open * 2);
    const { offsetTop: from, offsetHeight: tall } = options.name;
    // where the window is narrow, the lower links stand in front of the shoulders
    const low = Math.min(...tags.flatMap(({ spot, el }) => (spot && spot.y > dial.y + dial.r && Math.abs(spot.x - dial.x) < dial.r * 0.6 ? [spot.y - el.offsetHeight] : [])), from);
    const reach = view.h * 0.044;
    Object.assign(spot, view, dial, {
      half: Math.max(broad * scale.shut, dial.r * 1.35) + dial.r * 0.3,
      shade: low < from ? [low - reach * 0.6, low + reach * 0.2] : [from - reach, from + reach * 0.5],
      sink: low < from ? [mix(low, from, 0.35), from] : [from - dial.r * 0.02, from + tall + dial.r * 0.06],
    });
    sharpen();
    space.shut = [dial.r * 1.16, dial.r * 1.16];
    space.open = [...space.shut];
    for (const { spot, el } of tags) {
      if (!spot) continue;
      space.open[0] = Math.max(space.open[0], Math.abs(spot.x - dial.x) + el.offsetWidth);
      space.open[1] = Math.max(space.open[1], Math.abs(spot.y - dial.y) + el.offsetHeight);
    }
  };

  // ---------------------------------------------------------------- state
  let time = 0;
  const kick = new Spring(0, 3.2, 0.5); // when the head closes, everything feels it
  const lampX = new Spring(0, 1.6);
  const lampY = new Spring(0, 1.6);
  let painted = 0; // how far the brush stroke has come
  let rest = canHover && !calm ? 0 : APART; // how it stands when nobody points at it
  let arrived = false; // it flew in and closed
  let ready = false; // ...and may now open by itself, where there is no cursor to point with
  let over = false; // the cursor is on the helmet or its links
  let leaveAt = Infinity;
  let wasOpen = true;
  const apart = new Spring(1, 1.15);
  const body = new Spring(1, 3.4); // the size and place of the whole helmet, in step with its parts
  let hot: Tag | null = null;
  let coolAt = Infinity; // when the highlight goes out
  let chosenAt: number | null = null; // the angle of its link around the dial
  let mouse: { x: number; y: number } | null = null; // from the middle of the dial
  const attention = new Spring(0, 1.1); // 1: it looks at the cursor, 0: around by itself
  const cursorX = new Spring(0, 3.2); // the cursor, without the shakes of a hand
  const cursorY = new Spring(0, 3.2);
  let mouseMoved = false;
  let onCanvas = false;
  const yaw = new Spring(-1.5, 1.7, 0.92);
  const pitch = new Spring(PITCH, 1.7, 0.92);
  const trunk = new Spring(-0.6, 0.9); // the shoulders turn less than the head, and later
  const dawn = new Glide(0, 0.75); // the lamps come up
  const lateYaw = new Spring(-2.1, 1.15, 0.85); // the loose parts follow the head a moment later
  const latePitch = new Spring(PITCH, 1.15, 0.85);
  const power = new Glide(0, 2.4); // of the eyes
  let waveAt = -9; // when the last ripple ran around the dial
  let waveFrom = 0; // ...and the angle where it started
  let flashAt = -9; // when the eyes last lit up
  let blinkAt = 4;
  const isOpen = () => apart.target > 0.5;
  /** Runs around the dial and through the rain. One at a time: a second one would cut the first one short. */
  const ripple = () => {
    if (time - waveAt < 1.2) return;
    waveAt = time;
    root.dispatchEvent(new Event("wave"));
    waveFrom = mouse ? Math.atan2(cursorX.x, -cursorY.x) : 0;
  };

  const highlight = (tag: Tag | null) => {
    coolAt = Infinity;
    if (tag === hot) return;
    hot = tag;
    root.classList.toggle("has-hot", !!hot);
    for (const g of tags) g.el.classList.toggle("is-hot", g === hot);
    if (calm) settle();
  };

  /** Aims for the pose that fits what the visitor does right now. */
  const decide = () => {
    const was = isOpen();
    const goal = over ? APART : arrived && (canHover || ready) ? rest : arrived ? 0 : apart.target;
    if (goal === apart.target) return;
    apart.target = goal;
    apart.hz = over ? 1.7 : 1.4;
    if (isOpen() === was) return;
    if (isOpen()) ripple();
    else highlight(null);
    for (const g of tags) g.el.classList.toggle("is-shown", isOpen());
  };

  const setOver = (now: boolean) => {
    if (now) {
      leaveAt = Infinity;
      if (over) return;
      over = arrived = ready = true;
      decide();
    } else if (over && leaveAt === Infinity) leaveAt = time + 0.35; // time to cross the gap to a link
  };

  /** The link whose part is under the cursor: the part in front wins, and the current one is kept in doubt. */
  const tagUnder = (x: number, y: number): Tag | null => {
    const reach = Math.max(12, dial.r * 0.075);
    let best = "";
    let depth = -9;
    for (const part of parts) {
      if (part.screw || part.name === "body") continue;
      const bonus = hot?.owns.includes(part.name) ? 0.12 : 0;
      for (let i = 0; i < part.points.length; i += 3) {
        project(part.index, part.points[i], part.points[i + 1], part.points[i + 2]);
        if (seen[2] + bonus <= depth) continue;
        const dx = seen[0] * frame.scale + frame.shift[0] - x;
        const dy = seen[1] * frame.scale + frame.shift[1] - y;
        if (dx * dx + dy * dy < reach * reach) [depth, best] = [seen[2] + bonus, part.name];
      }
    }
    return tags.find((g) => g.owns.includes(best)) ?? null;
  };

  // ---------------------------------------------------------------- one frame
  const tick = (dt: number) => {
    time += dt;
    if (!arrived && time > 0.15) {
      arrived = true;
      decide();
    }
    if (!ready && time > 2.1) {
      ready = true;
      decide();
    }
    if (time > leaveAt) {
      over = false;
      leaveAt = Infinity;
      decide();
    }
    if (time > coolAt) highlight(null);

    const k = apart.step(dt);
    const openness = clamp(k / APART);
    if (mouse && mouseMoved && onCanvas) {
      mouseMoved = false;
      const under = isOpen() && openness > 0.3 ? tagUnder(mouse.x, mouse.y) : null;
      if (under) highlight(under);
      else if (hot && coolAt === Infinity) coolAt = time + 0.25;
      canvas.style.cursor = under ? "pointer" : "";
    } else if (openness < 0.95 && over) mouseMoved = true; // look again while the parts are still flying

    // the head follows the cursor, or looks around by itself
    if (mouse) {
      [cursorX.target, cursorY.target] = [mouse.x, mouse.y];
      if (attention.x < 0.01) [cursorX, cursorY].forEach((s) => s.jump());
    }
    attention.target = mouse ? 1 : 0;
    attention.step(dt);
    const [x, y] = [cursorX.step(dt), cursorY.step(dt)];
    const lookX = mix(drift(time * 0.9, 2) * 0.6, soft(x / (view.w * 0.62)), attention.x);
    const lookY = mix(drift(time * 0.8, 6) * 0.4, soft(y / (view.h * 0.7)), attention.x);
    const open = body.step(dt);
    body.target = openness;
    yaw.target = lateYaw.target = mix(TURN.shut, TURN.open, open) + lookX * mix(0.42, 0.2, open);
    pitch.target = latePitch.target = PITCH + lookY * mix(0.24, 0.13, open);
    yaw.step(dt);
    pitch.step(dt);
    lateYaw.step(dt);
    latePitch.step(dt);
    trunk.target = yaw.target - Math.sin(yaw.target) * 0.42;
    trunk.step(dt);

    // it breathes: it rises and sinks, and while it is shut its plates lift a little, from the visor to the back
    const breath = time * 1.3;
    const lift = calm ? 0 : Math.sin(breath - 0.9) * 0.013 + drift(time * 0.8, 8) * 0.009;
    const roll = drift(time * 0.7, 4) * 0.014 - yaw.v * 0.018;
    for (const part of parts) {
      const chosen = !!hot && isOpen() && hot.owns.includes(part.name);
      const swell = calm || part.screw ? 0 : (0.5 + 0.5 * Math.sin(breath - part.late * 5)) ** 2 * 0.034 * (1 - open);
      part.near.target = chosen ? 0.16 : swell; // the part that is pointed at comes forward
      part.fade.target = hot && !chosen && isOpen() ? 0.28 : 0;
      part.glow.target = chosen ? 1 : 0;

      if (part.still) {
        place(part, 0, part.name === "body" ? turnXYZ(0, trunk.x, 0) : turnXYZ(pitch.x, yaw.x, roll));
        frame.states[part.index * 4 + 1] = clamp(part.glow.step(dt));
        frame.states[part.index * 4 + 2] = clamp(part.fade.step(dt));
        continue;
      }
      const still = !(part.move[0] || part.move[1] || part.move[2]);
      part.apart.target = partAt(part, k) + (still ? 0 : part.near.step(dt));
      const amount = part.apart.step(dt);
      const loose = clamp(amount) * part.loose * 0.9;
      const head = turnXYZ(mix(pitch.x, latePitch.x, loose), mix(yaw.x, lateYaw.x, loose), roll);
      place(part, amount, head, drift(time * 1.1, part.late * 30 + part.home[0]) * clamp(amount) * 1.5);
      const o = part.index * 4;
      frame.states[o] = clamp(amount);
      frame.states[o + 1] = clamp(part.glow.step(dt));
      frame.states[o + 2] = clamp(part.fade.step(dt));
    }

    // the lamps move against the cursor, so that their light slides over the paint
    lampX.target = calm ? 0 : -lookX * 0.75;
    lampY.target = calm ? 0 : lookY * 0.4;
    const [ca, sa] = [Math.cos(lampX.step(dt)), Math.sin(lampX.x)];
    const [cb, sb] = [Math.cos(lampY.step(dt)), Math.sin(lampY.x)];
    frame.turn.set([ca, sa * sb, -sa * cb, 0, cb, sb, sa, -ca * sb, ca * cb]);

    // the brush stroke behind it, and the warm light it throws on the edges
    const warm = 0.3 * (1 - open * 0.72);
    frame.back = [warm, warm * 0.3, warm * 0.02];
    painted = calm ? 1 : Math.min(1, painted + dt / 2.4);
    const { stroke } = frame;
    stroke.time = time;
    stroke.grow = 1 - (1 - painted) ** 2.4;
    stroke.open = clamp(open);
    stroke.kick = kick.x;
    stroke.drift = [-lookX * 0.042, -lookY * 0.0315];

    const [ct, st] = [Math.cos(trunk.x), Math.sin(trunk.x)];
    frame.foot.set([ct, 0, -st, 0, 0, 1, 0, 0, st, 0, ct, 0, 0.15 * st, 0, -0.15 + 0.15 * ct, 1]);

    // when it has closed, a ripple runs around the dial and the eyes light up
    if (k > 0.3) wasOpen = true;
    else if (wasOpen && k < 0.06 && !isOpen() && !calm) {
      wasOpen = false;
      ripple();
      flashAt = time;
      kick.v += 1.1;
    }
    kick.step(dt);
    for (const part of parts) if (time > 1.1) part.apart.hz = 3.4;
    power.target = !isOpen() && k < 0.3 ? 1 : 0;
    const flash = Math.max(0, time - flashAt) / 0.2;
    if (time > blinkAt + 0.2) blinkAt = time + 2.4 + Math.random() * 4;
    frame.eyes[0] = power.step(dt) * (1 + 0.8 * flash * Math.exp(1 - flash) + 0.1 * Math.sin(breath - 0.9));
    frame.eyes[1] = 1 - 0.92 * Math.sin(clamp((time - blinkAt) / 0.2) * Math.PI) ** 2;
    frame.look[0] = lookX;
    frame.look[1] = lookY;

    // always centred in the dial, on its way from the shut size to the open size
    frame.scale = mix(scale.shut, scale.open, open) * (1 + kick.x * 0.05);
    frame.shift[0] = -mix(SHUT.cx * scale.shut, OPEN.cx * scale.open, open);
    frame.shift[1] = -mix(SHUT.cy * scale.shut + dial.r * RISE.up, OPEN.cy * scale.open, open) - lift * dial.r;
    frame.time = time;
    dawn.target = 1;
    frame.light = clamp(dawn.step(dt));
    frame.dial = clamp(frame.light * 1.6 - 0.6) * ease(open);

    const far = Math.hypot(x, y) / dial.r;
    // while the cursor leaves, the hand stays where it points, so that it goes on from there
    if (leaveAt === Infinity && isOpen()) chosenAt = hot?.spot ? Math.atan2(hot.spot.x - dial.x, dial.y - hot.spot.y) : null;
    clock.step(dt, {
      open: isOpen(),
      chosen: chosenAt,
      cursor: [Math.atan2(x, -y), attention.x * ease((far - 0.2) / 0.5) * ease((1.95 - far) / 0.9)],
      ripple: [waveFrom, time - waveAt],
    });
    frame.spin = clock.spin;

    for (const g of tags) {
      g.shown.target = isOpen() && (over || ready || calm) && g.spot && openness > 0.45 + g.order * 0.04 ? 1 : 0;
      g.shown.hz = isOpen() ? 3.4 : 7;
      g.hot.target = g === hot ? 1 : 0;
      const shown = clamp(g.shown.step(dt));
      const o = g.order;
      frame.lineStates[o * 2] = shown * (hot && g !== hot ? 0.45 : 1);
      frame.lineStates[o * 2 + 1] = clamp(g.hot.step(dt));
      if (!g.spot || shown < 0.004) continue;
      const { pivot } = g.at;
      project(g.at.index, pivot[0] + g.point[0], pivot[1] + g.point[1], pivot[2] + g.point[2]);
      const x = seen[0] * frame.scale + frame.shift[0];
      const y = seen[1] * frame.scale + frame.shift[1];
      frame.lines[o * 4] = mix(x, g.spot.x - dial.x, shown);
      frame.lines[o * 4 + 1] = mix(y, g.spot.y - dial.y - 0.8, shown);
      frame.lines[o * 4 + 2] = x;
      frame.lines[o * 4 + 3] = y;
    }

    // The rain belongs to the helmet: it makes room when the helmet opens, hurries for a moment, and a ring of orange
    // runs through it. The near letters drift against the turn of the head.
    const since = time - waveAt;
    weather.time = time;
    weather.fall += dt * (1 + 6 * since * Math.exp(-since * 3.2));
    weather.strength = calm ? 1 : clamp(weather.strength + (raining ? dt / 1.4 : -dt));
    weather.helmet[0] = dial.x;
    weather.helmet[1] = dial.y;
    weather.helmet[2] = mix(space.shut[0] * RAIN.clear, space.open[0], open);
    weather.helmet[3] = mix(space.shut[1] * RAIN.clear, space.open[1], open);
    weather.cursor = [dial.x + x, dial.y + y, attention.x * 0.8];
    weather.open = clamp(open * 1.4);
    weather.ring[0] = dial.r + since * 720;
    weather.ring[1] = calm ? 0 : (1 - Math.exp(-since * 9)) * Math.exp(-since * 1.7);
    weather.sway[0] = (TURN.shut - lateYaw.x) * 34;
    weather.sway[1] = (PITCH - latePitch.x) * 34;
    const strength = weather.strength;
    weather.strength *= RAIN.strength;
    painter.draw(frame, strength > 0.002 ? weather : null);
    weather.strength = strength;
  };

  /** Reduced motion: jumps straight to the finished pose and draws it once. */
  const settle = () => {
    apart.jump();
    for (let i = 0; i < 3; i++) {
      // the first rounds set the targets
      clock.jump();
      for (const s of [body, power, yaw, pitch, lateYaw, latePitch, trunk, dawn, kick, lampX, lampY]) s.jump();
      for (const p of parts) for (const s of [p.apart, p.near, p.fade, p.glow]) s.jump();
      for (const g of tags) for (const s of [g.shown, g.hot]) s.jump();
      tick(0);
    }
  };

  // ---------------------------------------------------------------- input
  const follow = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const box = root.getBoundingClientRect();
    const x = e.clientX - box.left - dial.x;
    const y = e.clientY - box.top - dial.y;
    if (!calm) mouse = { x, y };
    onCanvas = e.target === canvas;
    mouseMoved = true;
    const onLink = !!(e.target as Element).closest?.(".hh-link");
    // the whole dial opens it; once open, a little around it still counts
    setOver(onLink || (onCanvas && Math.hypot(x, y) < dial.r * (over ? 1.2 : 1.02)));
    if (!onCanvas && !onLink && hot && coolAt === Infinity) coolAt = time + 0.25;
    if (calm && onCanvas) {
      const under = tagUnder(x, y);
      canvas.style.cursor = under ? "pointer" : "";
      highlight(under);
    }
  };
  window.addEventListener("pointermove", follow, { passive: true, signal });
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      mouse = null;
      setOver(false);
      if (hot) coolAt = time;
    },
    { signal },
  );
  canvas.addEventListener(
    "click",
    (e) => {
      const box = canvas.getBoundingClientRect();
      const [x, y] = [e.clientX - box.left - dial.x, e.clientY - box.top - dial.y];
      const tag = Math.hypot(x, y) < dial.r * 1.25 ? tagUnder(x, y) : null;
      if (!tag) return;
      if (isOpen()) return tag.el.click();
      rest = APART; // a tap on the shut helmet, where there is no cursor to point with
      arrived = ready = true;
      decide();
      if (calm) settle();
    },
    { signal },
  );
  for (const g of tags) {
    g.el.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && highlight(g), { signal });
    g.el.addEventListener(
      "focus",
      () => {
        setOver(true);
        highlight(g);
      },
      { signal },
    );
    g.el.addEventListener(
      "blur",
      () => {
        setOver(false);
        highlight(null);
      },
      { signal },
    );
  }
  canvas.addEventListener("webglcontextlost", () => !signal.aborted && options.onLost(), { signal });

  // ---------------------------------------------------------------- go
  layout();
  const resize = new ResizeObserver(() => {
    layout();
    if (calm) settle();
    else tick(0);
  });
  [root, options.header, options.name, options.footer, ...options.links].forEach((el) => resize.observe(el));

  let request = 0;
  let last = 0;
  const gaps: number[] = []; // milliseconds between the last frames
  let before = 0; // the average before drawing fewer pixels
  let slowRounds = 0;
  let settled = false;
  /**
   * Too slow for smooth movement: draws fewer pixels, which is hard to see while things move. Undone if it does not help.
   * The aim is a new picture every time the screen can show one: 45 a second on a normal screen stutters more than 30.
   */
  const adapt = (gap: number) => {
    if (gap > 400 || !arrived) return;
    if (gaps.push(gap) < 45) return;
    gaps.sort((a, b) => a - b);
    const average = gaps.slice(0, 41).reduce((a, b) => a + b) / 41; // without the few that something else held up
    gaps.length = 0;
    // still slower than 22 pictures a second: the helmet matters more than the rain
    if (average > 45 && (settled || quality < 0.65)) raining = false;
    if (settled) return;
    if (before && average > (painter.slow ? 34 : 17.6) && average > before * 0.9) {
      quality /= 0.8;
      settled = true;
    } else if (average > (painter.slow ? 36 : 18.6) && quality > 0.65) {
      if (!before && ++slowRounds < 2 && average < 30) return; // maybe the page is still loading
      before = average;
      quality *= 0.8;
    } else {
      before = slowRounds = 0;
      return;
    }
    sharpen();
  };
  let pace = 16.7; // the usual time between frames
  let owed = 0;
  /** The time to move on by: evened out, so that one late picture is not followed by a jump. */
  const even = (gap: number) => {
    gap = Math.min(gap, 100);
    pace = mix(pace, gap, 0.12);
    owed += gap - pace;
    const part = owed * 0.25;
    owed -= part;
    return Math.max(0, pace + part) / 1000;
  };
  const loop = (now: number) => {
    request = requestAnimationFrame(loop);
    const gap = now - (last || now);
    last = now;
    if (gap) adapt(gap);
    tick(gap ? even(gap) : 0);
  };
  const watcher = new IntersectionObserver((entries) => {
    cancelAnimationFrame(request);
    last = 0;
    // nothing is drawn while the hero is scrolled away
    if (entries[entries.length - 1].isIntersecting && !calm) request = requestAnimationFrame(loop);
  }, { rootMargin: "-2px" }); // touching the edge is not in sight: the next page stands exactly there
  if (calm) {
    arrived = ready = true;
    apart.target = rest;
    time = 3;
    blinkAt = 9;
    for (const g of tags) g.el.classList.add("is-shown");
    settle();
  } else {
    tick(0);
    watcher.observe(root);
  }

  return {
    dispose: () => {
      listeners.abort();
      resize.disconnect();
      watcher.disconnect();
      cancelAnimationFrame(request);
      painter.dispose();
    },
  };
};
