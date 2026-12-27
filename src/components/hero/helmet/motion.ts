// Small helpers for movement: easing, springs and turning.
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Slow, never-repeating drift, so that standing still never looks frozen. */
export const drift = (t: number, seed = 0) =>
  (Math.sin(t * 0.61 + seed) + Math.sin(t * 0.37 + seed * 2.3) * 0.8 + Math.sin(t * 0.93 + seed * 4.1) * 0.35) / 2.15;

/** A spring, solved exactly: it moves the same way at any frame rate. hz: how quick. damping: 1 = no overshoot. */
export class Spring {
  v = 0;
  target: number;
  constructor(public x = 0, public hz = 1.6, public damping = 1) {
    this.target = x;
  }
  step(dt: number) {
    const w = this.hz * Math.PI * 2;
    const x = this.x - this.target;
    const d = Math.min(this.damping, 1);
    const fade = Math.exp(-d * w * dt);
    if (d > 0.999) {
      const c = this.v + w * x;
      this.x = this.target + (x + c * dt) * fade;
      this.v = (this.v - w * c * dt) * fade;
    } else {
      const s = w * Math.sqrt(1 - d * d);
      const c = (this.v + d * w * x) / s;
      const cos = Math.cos(s * dt);
      const sin = Math.sin(s * dt);
      this.x = this.target + (x * cos + c * sin) * fade;
      this.v = (this.v * cos - (x * s + c * d * w) * sin) * fade;
    }
    return this.x;
  }
  /** Straight to the end. */
  jump() {
    this.x = this.target;
    this.v = 0;
  }
}

/** Two springs in a row: it also starts softly, where a single one starts at full force. */
export class Glide {
  private first: Spring;
  private second: Spring;
  constructor(x = 0, hz = 2) {
    this.first = new Spring(x, hz);
    this.second = new Spring(x, hz);
  }
  get x() {
    return this.second.x;
  }
  get v() {
    return this.second.v;
  }
  get target() {
    return this.first.target;
  }
  set target(x: number) {
    this.first.target = x;
  }
  step(dt: number) {
    this.second.target = this.first.step(dt);
    return this.second.step(dt);
  }
  jump() {
    this.first.jump();
    this.second.target = this.first.x;
    this.second.jump();
  }
}

/** 3 x 3 turning matrices, stored by row. */
export type Turn = number[];
/** First around z, then y, then x. */
export const turnXYZ = (x: number, y: number, z: number): Turn => {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
};
/** Turns "up" into the given direction. */
export const turnUpTo = (to: readonly number[]): Turn => {
  const l = Math.hypot(to[0], to[1], to[2]);
  const [x, y, z] = [to[0] / l, to[1] / l, to[2] / l];
  const k = 1 / (1 + y);
  return [1 - x * x * k, x, -x * z * k, -x, y, -z, -x * z * k, z, 1 - z * z * k];
};
export const times = (a: Turn, b: Turn): Turn => {
  const out: Turn = [];
  for (let r = 0; r < 9; r += 3) for (let c = 0; c < 3; c++) out.push(a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]);
  return out;
};
