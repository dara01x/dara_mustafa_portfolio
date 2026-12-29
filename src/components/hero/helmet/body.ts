// The body of the robot: how its parts come out of the helmet, and where each of them is then. It draws nothing itself.
import { measure } from "./look";
import { clamp, times, turnUpTo, turnXYZ, type Turn } from "./motion";
import { DISTANCE, IDS, type Part } from "./painter";

export type Vec3 = [number, number, number];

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
const SPREAD = 0.8; // how far the parts travel
const SWIRL = 0.55; // the parts leave on a curve
/** How far apart the helmet comes by itself. */
export const APART = 0.88;

/** How far a part is out when the helmet is apart by k: the outside leaves first and returns last, all without a jolt. */
export const partAt = (part: { late: number }, k: number) => {
  const wait = part.late * STAGGER;
  const u = clamp((k / APART - wait) / (1 - wait));
  return u * u * (3 - 2 * u);
};

export const createBody = (found: Part[]) => {
  const parts = found.map(({ name, pivot, points, id: index }) => {
    const part = PARTS[name] ?? { move: [0, 0, 0] as Vec3, late: 0 };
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
      loose: clamp(Math.hypot(...part.move) / 0.8) * (part.screw ? 1.4 : 1), // the further out, the later it follows the head
    };
  });
  type BodyPart = (typeof parts)[number];

  /** Puts a part in its place: `amount` out of the helmet, on a head that faces `head`. spin: around its axle. drop: a jaw that opens. */
  const place = (m: Float32Array, part: BodyPart, amount: number, head: Turn, float = 0, spin = 0, drop = 0) => {
    const { move, turn, screw, pivot, home, index, size, lean, wide, tall } = part;
    const swirl = move[0] < 0 ? -SWIRL * (1 - amount) : SWIRL * (1 - amount);
    const [cos, sin, k] = [Math.cos(swirl), Math.sin(swirl), amount * SPREAD];
    const x = home[0] * wide + (move[0] * cos + move[2] * sin) * k;
    const y = home[1] * tall + move[1] * k + float * 0.018 - drop;
    const z = home[2] + (move[2] * cos - move[0] * sin) * k;
    let r = head;
    if (screw) r = times(times(head, part.base!), turnXYZ(0, amount * screw.turns * Math.PI * 2, 0));
    else if (turn || float || lean || drop)
      r = times(head, turnXYZ((turn?.[0] ?? 0) * amount + float * 0.02 - lean + drop * 0.9, (turn?.[1] ?? 0) * amount, float * 0.02));
    if (spin) r = times(r, turnXYZ(spin, 0, 0));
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
  };

  /** Where a point of a part is on the screen: x, y in units of the scale, and how close it is. */
  const seen = [0, 0, 0];
  const project = (m: Float32Array, index: number, x: number, y: number, z: number) => {
    const o = index * 16;
    seen[2] = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14];
    const k = DISTANCE / (DISTANCE - seen[2]);
    seen[0] = (m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]) * k;
    seen[1] = -(m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]) * k;
  };

  /** The real outline of the head when it is apart by k, so that it can be fitted and centred exactly. */
  const outline = (k: number, pitch: number, yaw: number) => {
    const m = new Float32Array(IDS * 16);
    const head = turnXYZ(pitch, yaw, 0);
    let [x0, x1, y0, y1] = [9, -9, 9, -9];
    for (const part of parts) {
      if (part.screw || part.still) continue;
      place(m, part, partAt(part, k), head);
      for (let i = 0; i < part.points.length; i += 3) {
        project(m, part.index, part.points[i], part.points[i + 1], part.points[i + 2]);
        x0 = Math.min(x0, seen[0]);
        x1 = Math.max(x1, seen[0]);
        y0 = Math.min(y0, seen[1]);
        y1 = Math.max(y1, seen[1]);
      }
    }
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  return { parts, seen, place, project, outline };
};
export type Body = ReturnType<typeof createBody>;
