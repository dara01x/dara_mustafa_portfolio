// How the dial around the helmet moves, like the face of a good watch: nothing ticks, everything glides.
// Shut, an orange hand sweeps around it. Open, the hand grows into the arc and points at the chosen page.
import { Glide, Spring, clamp, ease } from "./motion";
import { TICKS } from "./painter";

const FULL = Math.PI * 2;
const STEP = FULL / TICKS;
const rad = (degrees: number) => (degrees / 180) * Math.PI;

const HOME = { middle: rad(41.25), length: rad(75.5) }; // the arc when the helmet is open
const CHOSEN = rad(34); // its length when it points at a page
const HAND = rad(58); // the length of the sweeping hand, which fades out towards its end
const SWEEP = FULL / 9; // how fast that hand goes: once around in 9 seconds
const CREEP = FULL / 260; // the ring itself never quite stands still
/**
 * How far the ring turns when the helmet opens: from one long tick to the next, and not in a hurry. A tick that moves
 * further from one picture to the next than half the way to its neighbour would seem to flicker or run backwards.
 */
const NOTCH = rad(30);
const RIPPLE = 1.25; // seconds that a ripple takes

/** The shortest way from one angle to another. Angles run clockwise from the top. */
const way = (from: number, to: number) => {
  const d = (((to - from) % FULL) + FULL) % FULL;
  return d > Math.PI ? d - FULL : d;
};
const bell = (d: number, width: number) => Math.exp(-((d / width) ** 2));

export interface ClockState {
  open: boolean;
  /** The angle of the chosen page. */
  chosen: number | null;
  /** Where the cursor is around the dial, and how much the ticks there stretch towards it. */
  cursor: [number, number];
  /** A ripple that runs around both sides: the angle where it starts, and the seconds since then. */
  ripple: [number, number];
}

export const createClock = () => {
  /** How far each tick has grown. */
  const heights = new Float32Array(TICKS);
  const speeds = new Float32Array(TICKS);
  /** The hand: where it starts, its length, its thickness (1 = the open arc), and how much it fades out to its end. */
  const hand: [number, number, number, number] = [HOME.middle - HOME.length / 2, HOME.length, 1, 0];
  const middle = new Glide(HOME.middle, 2.3);
  const length = new Glide(HOME.length, 2.3);
  const thick = new Glide(1, 2.3);
  const tail = new Glide(0, 2);
  const sweep = new Spring(0, 0.7);
  const notch = new Glide(0, 1.1);
  const chosen = new Spring(0, 2.6);
  let creep = 0;
  let aim: number | null = HOME.middle; // null: it sweeps

  return {
    heights,
    hand,
    spin: 0,
    step(dt: number, state: ClockState) {
      // ---- the ring
      creep += CREEP * dt;
      notch.target = state.open ? NOTCH : 0;
      this.spin = creep + notch.step(dt);

      // ---- the hand
      const wanted = state.open ? (state.chosen ?? HOME.middle) : null;
      if (wanted !== aim) {
        aim = wanted;
        const ahead = middle.x + middle.v * 0.16; // so that it slows down instead of turning back
        middle.target = aim === null ? ahead : ahead + way(ahead, aim);
      }
      sweep.target = aim === null ? SWEEP : 0;
      sweep.step(dt);
      if (aim === null) middle.target += sweep.x * dt;
      length.target = !state.open ? HAND : state.chosen === null ? HOME.length : CHOSEN;
      thick.target = state.open ? 1 : 0.42;
      tail.target = state.open ? 0 : 1;
      hand[1] = length.step(dt);
      hand[0] = middle.step(dt) - hand[1] / 2;
      hand[2] = thick.step(dt);
      hand[3] = clamp(tail.step(dt));
      chosen.target = state.open && state.chosen !== null ? 1 : 0;
      chosen.step(dt);

      // ---- the ticks: every one is a small spring of its own, so whatever pulls at them, they move softly
      const t = state.ripple[1] / RIPPLE;
      const front = (1 - (1 - clamp(t)) ** 2) * Math.PI * 1.12;
      const height = t < 1 ? 1.15 * ease(t * 5) * (1 - ease(t)) : 0;
      const head = hand[0] + hand[1];
      const w = 5.5 * FULL;
      const fade = Math.exp(-w * dt);
      for (let i = 0; i < TICKS; i++) {
        const at = i * STEP + this.spin;
        let pull = state.cursor[1] * bell(way(at, state.cursor[0]), 0.24);
        if (height > 0.001) pull += height * bell(Math.abs(way(at, state.ripple[0])) - front, 0.36);
        if (hand[3] > 0.001) {
          const behind = way(at, head);
          pull += hand[3] * 0.85 * (behind > 0 ? Math.exp(-behind / 0.42) : bell(behind, 0.09));
        }
        if (chosen.x > 0.001) pull += chosen.x * 0.9 * bell(way(at, middle.x), 0.3);
        const x = heights[i] - pull;
        const c = speeds[i] + w * x;
        heights[i] = pull + (x + c * dt) * fade;
        speeds[i] = (speeds[i] - w * c * dt) * fade;
      }
    },
    /** Straight to the end. */
    jump() {
      for (const s of [middle, length, thick, tail, sweep, notch, chosen]) s.jump();
    },
  };
};
