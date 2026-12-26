// How the helmet moves: it follows the cursor, comes apart as soon as it is pointed at, and its parts are the links.
import { prefersCalm } from "../links";
import { measureDial, type Dial, type Spot } from "./dial";
import { Spring, clamp, drift, ease, mix, times, turnUpTo, turnXYZ, type Turn } from "./motion";
import { DISTANCE, MAX_LINES, createPainter, type Frame } from "./painter";
import { createRain, type Box, type Rain, type Weather } from "./rain";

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

/** The part and the point on it where each link's line ends, and all the parts that belong to the link. */
const LINKS: Record<string, { part: string; point: Vec3; owns: string[] }> = {
  about: { part: "brow", point: [0.16, 0.12, 0.2], owns: ["brow", "crownL", "crownR", "chip", "core"] },
  projects: { part: "visor", point: [0.3, 0, 0.22], owns: ["visor", "eyes"] },
  contact: { part: "jaw", point: [0.1, -0.1, 0.36], owns: ["jaw", "mask", "cheekL", "cheekR", "neck"] },
  experience: { part: "rearL", point: [0.1, 0.2, 0], owns: ["rearL", "rearR"] },
  clients: { part: "earL", point: [0.05, -0.1, 0], owns: ["earL", "earR"] },
  skills: { part: "earinL", point: [0.1, 0, 0], owns: ["earinL", "earinR"] },
};

const SPREAD = 0.8; // how far the parts travel
const TURN = { shut: -0.58, open: -0.86 }; // which way the helmet faces
const PITCH = 0.1;
const APART = 0.88; // how far apart it comes by itself
const SWIRL = 0.55; // the parts leave on a curve
const ARC = (75.5 / 180) * Math.PI; // the orange arc when everything is apart

interface HelmetOptions {
  root: HTMLElement;
  header: HTMLElement;
  text: HTMLElement;
  footer: HTMLElement;
  canvas: HTMLCanvasElement;
  /** The background, as large as the hero. */
  sky: HTMLCanvasElement;
  links: HTMLAnchorElement[];
  /** The graphics card gave up. */
  onLost: () => void;
}

export interface Helmet {
  dispose: () => void;
}

export const createHelmet = async (options: HelmetOptions): Promise<Helmet> => {
  const { root, canvas, sky } = options;
  const calm = prefersCalm();
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const listeners = new AbortController();
  const { signal } = listeners;
  const paper = getComputedStyle(root).getPropertyValue("--paper").trim();
  const painter = await createPainter(canvas, paper);

  // ---------------------------------------------------------------- parts
  const parts = painter.parts.map(({ name, pivot, points }, index) => {
    const part = PARTS[name] ?? { move: [0, 0, 0] as Vec3, late: 0 };
    const reach = Math.hypot(...part.move);
    return {
      ...part,
      name,
      index,
      pivot,
      points,
      home: part.screw?.at ?? pivot,
      base: part.screw && turnUpTo(part.screw.head),
      loose: clamp(reach / 0.8) * (part.screw ? 1.4 : 1), // the further out, the later it follows the head
      apart: new Spring(1, 4.2, 0.68),
      near: new Spring(0, 5, 0.75),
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

  const frame: Frame = {
    scale: 1,
    shift: [0, 0],
    radius: 1,
    matrices: new Float32Array(parts.length * 16),
    states: new Float32Array(parts.length * 4),
    look: [0, 0],
    eyes: [0, 1],
    spin: 0,
    arc: 0,
    bump: [0, 0],
    wave: [0, 0],
    shadow: [0.75, 0.4],
    lines: new Float32Array(MAX_LINES * 4),
    lineStates: new Float32Array(MAX_LINES * 2),
  };

  /** Puts a part in its place: `amount` out of the helmet, on a head that faces `head`. */
  const place = (part: HelmetPart, amount: number, head: Turn, float = 0) => {
    const { move, turn, screw, pivot, home, index } = part;
    const m = frame.matrices;
    const swirl = move[0] < 0 ? -SWIRL * (1 - amount) : SWIRL * (1 - amount);
    const [cos, sin, k] = [Math.cos(swirl), Math.sin(swirl), amount * SPREAD];
    const x = home[0] + (move[0] * cos + move[2] * sin) * k;
    const y = home[1] + move[1] * k + float * 0.018;
    const z = home[2] + (move[2] * cos - move[0] * sin) * k;
    let r = head;
    if (screw) r = times(times(head, part.base!), turnXYZ(0, amount * screw.turns * Math.PI * 2, 0));
    else if (turn || float) r = times(head, turnXYZ((turn?.[0] ?? 0) * amount + float * 0.02, (turn?.[1] ?? 0) * amount, float * 0.02));
    const o = index * 16;
    const hidden = screw && amount < 0.05 ? 1e4 : 0; // inside the shut helmet
    for (let row = 0; row < 3; row++) {
      const [a, b, c] = [r[row * 3], r[row * 3 + 1], r[row * 3 + 2]];
      m[o + row] = a;
      m[o + 4 + row] = b;
      m[o + 8 + row] = c;
      m[o + 12 + row] =
        head[row * 3] * x + head[row * 3 + 1] * y + head[row * 3 + 2] * z - (a * pivot[0] + b * pivot[1] + c * pivot[2]) + hidden;
    }
    m[o + 15] = 1;
    frame.states[index * 4] = amount;
  };
  /** How far a part is out when the helmet is apart by k: the outside leaves first and returns last. */
  const partAt = (part: { late: number }, k: number) => clamp((k - part.late) / (1 - LATEST));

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
      if (part.screw) continue;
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

  // The rain leaves this much space around the helmet: to the sides and up, when shut and when open
  const space = { shut: [1, 1], open: [1, 1] };
  let rain: Rain | null = null;
  let raining = true; // false on computers that cannot keep up
  const weather: Weather = { time: 0, fall: 60, strength: 0, helmet: [0, 0, 1, 1], ring: [0, 0], open: 0, sway: [0, 0] };
  /** The text that the rain keeps away from. */
  const textBoxes = () => {
    const boxes: Box[] = [];
    const words = document.createRange();
    const from = root.getBoundingClientRect().left;
    for (const el of [...options.header.children, ...options.text.children, options.footer.lastElementChild] as HTMLElement[]) {
      if (!el.offsetHeight) continue;
      words.selectNodeContents(el);
      const { left, right } = words.getBoundingClientRect();
      const top = el.offsetTop + (el.offsetParent === root ? 0 : (el.offsetParent as HTMLElement).offsetTop);
      boxes.push([left - from, top, right - from, top + el.offsetHeight]);
    }
    return boxes;
  };
  const linkBoxes = () =>
    tags.flatMap(({ spot, el }): Box[] => {
      if (!spot) return [];
      const left = spot.side < 0 ? spot.x - el.offsetWidth : spot.x;
      return [[left, spot.y - el.offsetHeight, left + el.offsetWidth, spot.y]];
    });
  const sharpen = () => {
    const side = canvas.clientWidth;
    const pixels = Math.min(window.devicePixelRatio || 1, 2, 1500 / side);
    painter.resize(side, Math.max(0.5, (painter.slow ? Math.min(pixels, 1) : pixels) * quality));
    const [w, h] = [root.clientWidth, root.clientHeight];
    const skyPixels = Math.min(window.devicePixelRatio || 1, painter.slow ? 0.75 : 2, 2600 / Math.max(w, h));
    rain?.resize(w, h, Math.max(0.42, skyPixels * quality), textBoxes(), linkBoxes());
  };
  const layout = () => {
    const found = measureDial(options);
    dial = found.dial;
    for (const g of tags) g.spot = found.spots.get(g.el.dataset.id!);
    sharpen();
    scale.open = Math.min((dial.r * 1.72) / OPEN.w, (dial.r * 1.62) / OPEN.h);
    scale.shut = Math.min((dial.r * 1.4) / SHUT.h, scale.open * 1.7);
    frame.radius = dial.r;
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
  let rest = canHover && !calm ? 0 : APART; // how it stands when nobody points at it
  let arrived = false; // it flew in and closed
  let ready = false; // ...and may now open by itself, where there is no cursor to point with
  let over = false; // the cursor is on the helmet or its links
  let leaveAt = Infinity;
  let wasOpen = true;
  const apart = new Spring(1, 1.15);
  let hot: Tag | null = null;
  let coolAt = Infinity; // when the highlight goes out
  let mouse: { x: number; y: number } | null = null; // from the middle of the dial
  let mouseMoved = false;
  let onCanvas = false;
  const yaw = new Spring(-1.5, 1.7, 0.8);
  const pitch = new Spring(PITCH, 1.7, 0.8);
  const lateYaw = new Spring(-2.1, 1.15, 0.7); // the loose parts follow the head a moment later
  const latePitch = new Spring(PITCH, 1.15, 0.7);
  const zoom = new Spring(1, 4, 0.4);
  const spin = new Spring(-1.2, 1.5, 0.8);
  const bump = new Spring(0, 4);
  let waveAt = -9; // when the last ripple ran around the dial
  let flashAt = -1; // when the eyes last lit up
  let blinkAt = 4;
  let breatheAt = 6; // when the shut plates lift in a wave, to show that they open
  const isOpen = () => apart.target > 0.5;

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
    apart.hz = over ? 2.1 : 1.6;
    if (isOpen() === was) return;
    waveAt = time;
    if (isOpen()) zoom.v -= 1.1; // a short dip before it springs open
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
      if (part.screw) continue;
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
    const lookX = mouse ? clamp(mouse.x / (root.clientWidth * 0.55), -1, 1) : drift(time * 0.9, 2) * 0.6;
    const lookY = mouse ? clamp(mouse.y / (root.clientHeight * 0.6), -1, 1) : drift(time * 0.8, 6) * 0.4;
    yaw.target = lateYaw.target = mix(TURN.shut, TURN.open, openness) + lookX * mix(0.42, 0.2, openness);
    pitch.target = latePitch.target = PITCH + lookY * mix(0.24, 0.13, openness);
    yaw.step(dt);
    pitch.step(dt);
    lateYaw.step(dt);
    latePitch.step(dt);

    // now and then the shut plates lift in a wave, from the visor to the back
    if (over || !canHover || !arrived) breatheAt = time + 5;
    else if (time > breatheAt + 1.2) breatheAt = time + 6;
    const breath = (time - breatheAt) / 0.9;

    const roll = drift(time * 0.7, 4) * 0.014 - yaw.v * 0.022;
    let furthest = 0;
    for (const part of parts) {
      part.apart.target = partAt(part, k);
      if (!breath || breath < 0 || breath > 1.3) part.near.target = 0;
      else part.near.target = 0.07 * Math.exp(-(((breath - 0.2 - part.late * 2) / 0.16) ** 2));
      const chosen = !!hot?.owns.includes(part.name);
      if (chosen && isOpen()) part.near.target = 0.16; // the part that is pointed at comes forward
      part.fade.target = hot && !chosen && isOpen() ? 0.28 : 0;
      part.glow.target = chosen ? 1 : 0;

      const amount = Math.max(-0.015, part.apart.step(dt) + (part.move[0] || part.move[1] || part.move[2] ? part.near.step(dt) : 0));
      furthest = Math.max(furthest, Math.abs(part.apart.x));
      const loose = clamp(amount) * part.loose * 0.9;
      const head = turnXYZ(mix(pitch.x, latePitch.x, loose), mix(yaw.x, lateYaw.x, loose), roll);
      place(part, amount, head, drift(time * 1.1, part.late * 30 + part.home[0]) * clamp(amount));
      const o = part.index * 4;
      frame.states[o] = clamp(amount);
      frame.states[o + 1] = clamp(part.glow.step(dt));
      frame.states[o + 2] = clamp(part.fade.step(dt));
    }

    // it snaps shut: a small knock, a ripple around the dial, and the eyes light up
    if (furthest > 0.3) wasOpen = true;
    else if (wasOpen && furthest < 0.06 && !isOpen() && !calm) {
      wasOpen = false;
      zoom.v += 0.75;
      waveAt = flashAt = time;
    }
    if (time > blinkAt + 0.16) blinkAt = time + 2.2 + Math.random() * 4;
    const sinceFlash = time - flashAt;
    const flicker = sinceFlash < 0.22 ? (Math.sin(sinceFlash * 90) > 0 ? 1 : 0.15) : 1 + 0.9 * Math.exp(-(sinceFlash - 0.22) * 5);
    frame.eyes[0] = flashAt < 0 ? 0 : flicker * (1 - ease(openness * 3));
    frame.eyes[1] = 1 - 0.92 * Math.sin(clamp((time - blinkAt) / 0.16) * Math.PI);
    frame.look[0] = lookX;
    frame.look[1] = lookY;

    // always centred in the dial, on its way from the shut size to the open size
    const open = clamp(openness * 1.02);
    const pulse = zoom.step(dt);
    frame.scale = mix(scale.shut, scale.open, open) * pulse;
    frame.shift[0] = -mix(SHUT.cx * scale.shut, OPEN.cx * scale.open, open) * pulse;
    frame.shift[1] = -mix(SHUT.cy * scale.shut, OPEN.cy * scale.open, open) * pulse + drift(time * 0.8, 8) * dial.r * 0.012;
    frame.shadow[0] = mix(0.56, 0.78, open);
    frame.shadow[1] = mix(0.5, 0.42, open);

    spin.target = openness * Math.PI * 0.5;
    frame.spin = spin.step(dt);
    frame.arc = clamp(k) * ARC;
    const far = mouse ? Math.hypot(mouse.x, mouse.y) / dial.r : 9;
    bump.target = mouse && far > 0.25 ? clamp(1.9 - far) : 0;
    if (mouse) frame.bump[0] = Math.atan2(mouse.x, -mouse.y);
    frame.bump[1] = bump.step(dt);
    const wave = (time - waveAt) / 0.7;
    frame.wave[0] = wave * Math.PI * 2;
    frame.wave[1] = wave > 0 && wave < 1 ? Math.sin(wave * Math.PI) * 1.2 : 0;

    for (const g of tags) {
      g.shown.target = isOpen() && g.spot && openness > 0.45 + g.order * 0.04 ? 1 : 0;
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

    painter.draw(frame);

    if (!rain) return;
    // The rain belongs to the helmet: it makes room when the helmet opens, hurries for a moment, and a ring of orange
    // runs through it. The near letters drift against the turn of the head.
    const since = Math.max(0, time - waveAt);
    weather.time = time;
    weather.fall += dt * (1 + 6 * since * Math.exp(-since * 3.2));
    weather.strength = calm ? 1 : clamp(weather.strength + (raining ? dt / 1.4 : -dt));
    if (!raining && !weather.strength) {
      rain.dispose();
      rain = null;
      return;
    }
    weather.helmet[0] = dial.x;
    weather.helmet[1] = dial.y;
    weather.helmet[2] = mix(space.shut[0], space.open[0], open);
    weather.helmet[3] = mix(space.shut[1], space.open[1], open);
    weather.open = clamp(openness * 1.4);
    weather.ring[0] = dial.r + since * 720;
    weather.ring[1] = calm ? 0 : Math.exp(-since * 1.7);
    weather.sway[0] = (TURN.shut - lateYaw.x) * 34;
    weather.sway[1] = (PITCH - latePitch.x) * 34;
    rain.draw(weather);
  };

  /** Reduced motion: jumps straight to the finished pose and draws it once. */
  const settle = () => {
    apart.jump();
    zoom.jump();
    for (let i = 0; i < 2; i++) {
      // the first round sets the targets
      for (const s of [yaw, pitch, lateYaw, latePitch, spin, bump, zoom]) s.jump();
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
      const tag = tagUnder(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2);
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
  createRain(sky, paper)
    .then((made) => {
      if (signal.aborted) return made.dispose();
      rain = made;
      sharpen();
      if (calm) settle();
    })
    .catch((error) => console.warn("No rain here.", error));
  sky.addEventListener("webglcontextlost", () => {
    sky.style.visibility = "";
    rain = null;
  }, { signal });
  const resize = new ResizeObserver(() => {
    layout();
    if (calm) settle();
    else tick(0);
  });
  [root, options.header, options.text, options.footer, ...options.links].forEach((el) => resize.observe(el));

  let request = 0;
  let last = 0;
  let average = 16; // milliseconds between frames
  let counted = 0;
  let averageBefore = 0; // drawing fewer pixels
  let settled = false;
  /** Too slow for smooth movement: draws fewer pixels, which is hard to see while things move. Undone if it does not help. */
  const adapt = (gap: number) => {
    if (gap > 400) return;
    average = mix(average, gap, 0.06);
    if (++counted < 45) return;
    counted = 0;
    // still slower than 22 pictures a second: the helmet matters more than the rain
    if (average > 45 && (settled || quality < 0.6)) raining = false;
    if (settled) return;
    if (averageBefore && average > averageBefore * 0.88) {
      quality /= 0.75;
      settled = true;
    } else if (average > 24 && quality > 0.6) {
      averageBefore = average;
      quality *= 0.75;
    } else {
      averageBefore = 0;
      return;
    }
    sharpen();
  };
  const loop = (now: number) => {
    request = requestAnimationFrame(loop);
    const gap = now - (last || now);
    last = now;
    if (gap) adapt(gap);
    tick(clamp(gap / 1000, 0, 0.05));
  };
  const view = new IntersectionObserver((entries) => {
    cancelAnimationFrame(request);
    last = 0;
    // nothing is drawn while the hero is scrolled away
    if (entries[entries.length - 1].isIntersecting && !calm) request = requestAnimationFrame(loop);
  });
  if (calm) {
    arrived = ready = true;
    apart.target = rest;
    time = 3;
    flashAt = 0;
    blinkAt = 9;
    for (const g of tags) g.el.classList.add("is-shown");
    settle();
  } else {
    tick(0);
    view.observe(root);
  }

  return {
    dispose: () => {
      listeners.abort();
      resize.disconnect();
      view.disconnect();
      cancelAnimationFrame(request);
      painter.dispose();
      rain?.dispose();
    },
  };
};
