// Pictures that are brushed onto the page when they come into sight. Pointing at one paints its next picture over it.
import { prefersCalm } from "../hero/links";
import { clamp } from "../hero/helmet/motion";
import { createPaint, cover, rows, type Box, type Paint, type Picture, type Stroke } from "./paint";

export interface Frame {
  /** Has a canvas in it, and an image in case nothing can be painted. */
  el: HTMLElement;
  shots: string[];
  left?: boolean;
  bleed?: boolean;
  light?: boolean;
}
const [ROWS, STAGGER, SWEEP, LEAD] = [5, 0.085, 0.62, 0.3];
const END = SWEEP + STAGGER * ROWS + 0.12;
const REST = 1.5; // seconds that a picture stays while the mouse is on it
/** Starts and ends gently. */
export const smooth = (t: number) => ((t = clamp(t)), t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** The strokes that paint a picture of this size, and the orange ones below it. */
export const field = (paint: Paint, w: number, h: number, light = false) => {
  const m = w * 0.022;
  const [top, high] = light ? [0.06, 0.88] : [0.03, 0.94];
  const [below, highBelow] = light ? [0.025, 0.95] : [0.062, 0.876];
  return {
    strokes: rows(paint, [m, h * top, w - 2 * m, h * high], ROWS, { slant: 0.028, over: 0.7, out: m * 0.7, unit: w * 0.5 }),
    under: rows(paint, [m, h * below, w - 2 * m, h * highBelow], 3, { slant: light ? 0.028 : 0.054, over: 0.52, out: m, unit: w * 0.62 }),
  };
};
/** Where the picture itself goes: a little smaller than what is painted, so that the rough edges take the colours of
 * its border and nothing is cut off. */
const inner = ({ w, h, bleed, light }: { w: number; h: number; bleed?: boolean; light?: boolean }): Box =>
  bleed ? [0, 0, w, h] : light ? [w * 0.068, h * 0.1, w * 0.864, h * 0.8] : [w * 0.046, h * 0.075, w * 0.908, h * 0.86];
/** The ragged ends of the strokes, each a little different. */
export const ends = (s: Stroke, i: number) => ({
  from: s.unit * (0.05 + 0.035 * ((i * 0.618) % 1)),
  end: s.length - s.unit * (0.05 + 0.035 * ((i * 0.618 + 0.5) % 1)),
});

/** One brush paints all of them, each into its own canvas. Gives what ends it. */
export const paintPictures = (frames: Frame[]) => {
  const calm = prefersCalm();
  const all = frames.map((f) => ({
    ...f,
    canvas: f.el.querySelector("canvas")!,
    w: 0,
    h: 0,
    pics: [] as (Picture | null | undefined)[],
    now: -1, // the picture that is there, and the one that is being painted
    next: 0,
    t: 0,
    rest: 0,
    seen: false,
    over: false,
  }));
  type One = (typeof all)[number];
  let paint: Paint | null = null;
  let [w, h, request, last] = [0, 0, 0, 0];
  let gone = false;
  /** The strokes for each size of a picture. */
  let sets = new Map<string, { strokes: Stroke[]; under: Stroke[] }>();

  const load = async (o: One, i: number) => {
    if (!paint || i in o.pics) return;
    o.pics[i] = undefined;
    const picture = await paint.picture(o.shots[i]);
    if (gone) return;
    o.pics[i] = picture;
    if (picture) wake();
    else if (o.now < 0) o.el.classList.add("is-plain");
  };
  const lines = ({ w, h, light }: One) => {
    const key = `${w} ${h} ${light}`;
    if (!sets.has(key)) sets.set(key, field(paint!, w, h, light));
    return sets.get(key)!;
  };

  /** Everything that is seen at this moment of the painting. */
  const draw = (o: One, t: number) => {
    if (!paint || !o.w || !o.h) return;
    // without a graphics card: fewer pixels while it moves, all of them once it stands still
    if (paint.slow) paint.size(w, h, 6e6, t > END ? 1.1e6 : 1.1e5);
    const { strokes, under } = lines(o);
    const old = o.now >= 0 ? o.pics[o.now] : null;
    const pic = o.pics[o.next];
    const sweep = (s: Stroke, at: number) => s.length * (1 + LEAD * 1.4) * smooth(at);
    const heads = strokes.map((s, i) => sweep(s, (t - i * STAGGER - (old ? 0 : 0.1)) / SWEEP));
    paint.clear();
    // the orange paint below, which stays to be seen at the edges
    under.forEach((s, i) => {
      const { from, end } = ends(s, i);
      paint!.draw(s, { from, to: Math.min(end, o.now >= 0 ? end : sweep(s, (t - i * 0.1) / SWEEP)), full: 0.6, shift: i * 700 });
    });
    if (old)
      strokes.forEach((s, i) => {
        const { from, end } = ends(s, i);
        paint!.draw(s, { from, to: end, picture: old, box: cover(old, inner(o), o.left), full: 0.6, shift: i * 517 });
      });
    strokes.forEach((s, i) => {
      const { from, end } = ends(s, i);
      const [to, lead] = [heads[i], s.length * LEAD];
      if (to > 0 && to < s.length * (1 + LEAD * 1.35)) paint!.draw(s, { from: Math.max(from, to - lead * 1.5), to: Math.min(to, end), full: 0.25, shift: i * 517 });
    });
    if (pic)
      strokes.forEach((s, i) => {
        const { from, end } = ends(s, i);
        paint!.draw(s, { from, to: Math.min(heads[i] - s.length * LEAD, end), picture: pic, box: cover(pic, inner(o), o.left), full: 0.6, shift: i * 517 });
      });
    const [cw, ch] = [Math.round((paint.canvas.width * o.w) / w), Math.round((paint.canvas.height * o.h) / h)];
    const { canvas } = o;
    if (canvas.width !== cw || canvas.height !== ch) [canvas.width, canvas.height] = [cw, ch];
    const pen = canvas.getContext("2d")!;
    pen.clearRect(0, 0, cw, ch);
    pen.drawImage(paint.canvas, 0, 0, cw, ch, 0, 0, cw, ch);
  };

  const size = () => {
    let changed = false;
    for (const o of all) {
      const { clientWidth, clientHeight } = o.el;
      if (o.w !== clientWidth || o.h !== clientHeight) [o.w, o.h, changed] = [clientWidth, clientHeight, true];
    }
    if (!changed || !paint) return;
    [w, h] = [Math.max(1, ...all.map((o) => o.w)), Math.max(1, ...all.map((o) => o.h))];
    paint.size(w, h);
    for (const { strokes, under } of sets.values()) paint.drop([...strokes, ...under]);
    sets = new Map();
    for (const o of all) if (o.now >= 0) draw(o, 9);
  };
  const turn = (o: One) => {
    const n = (o.now + 1) % o.shots.length;
    void load(o, n);
    if (o.pics[n]) [o.next, o.t] = [n, 0];
  };
  const step = (dt: number) => {
    if (paint!.isLost()) return false;
    size();
    let more = false;
    for (const o of all) {
      if (!o.seen || !o.pics[o.next]) continue;
      if (o.now !== o.next) {
        more = true;
        o.t = calm ? 9 : o.t + dt;
        draw(o, o.t);
        if (o.t > END) [o.now, o.t, o.rest] = [o.next, 0, 0];
      } else if (o.over && o.shots.length > 1) {
        // while the mouse stays on it, one picture after the other
        more = true;
        o.rest += dt;
        if (o.rest > REST) turn(o);
      }
    }
    return more;
  };
  const loop = (now: number) => {
    const more = step(Math.min(now - (last || now), 50) / 1000);
    last = now;
    request = more ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (request || gone || !paint) return;
    last = 0;
    request = requestAnimationFrame(loop);
  };
  /** The graphics card had dropped it: what is painted stays, the rest is loaded again. */
  const again = () => {
    sets = new Map();
    [w, h] = [Math.max(1, w), Math.max(1, h)];
    paint!.size(w, h);
    for (const o of all) {
      o.pics = [];
      [o.next, o.t] = [Math.max(0, o.now), 0];
      if (o.seen) void load(o, o.next);
    }
  };

  try {
    paint = createPaint(document.createElement("canvas"), again);
  } catch (error) {
    console.warn("No paint here.", error);
  }
  if (!paint) {
    for (const { el } of all) el.classList.add("is-plain");
    return () => {};
  }
  const of = (e: IntersectionObserverEntry) => all.find((o) => o.el === e.target)!;
  // pictures load a window ahead; the painting starts once a good part of them is seen
  const near = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && void load(of(e), 0)), { rootMargin: "120% 0px" });
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) of(e).seen = e.isIntersecting;
      wake();
    },
    { threshold: 0.22 },
  );
  const resize = new ResizeObserver(size);
  const leaves = all.map((o) => {
    for (const observer of [near, seen, resize]) observer.observe(o.el);
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      o.over = true;
      for (let i = 1; i < o.shots.length; i++) void load(o, i);
      if (o.now === o.next && o.now >= 0 && o.shots.length > 1) turn(o);
      wake();
    };
    const leave = () => {
      o.over = false;
    };
    o.el.addEventListener("pointerenter", enter);
    o.el.addEventListener("pointerleave", leave);
    return () => {
      o.el.removeEventListener("pointerenter", enter);
      o.el.removeEventListener("pointerleave", leave);
    };
  });
  return () => {
    gone = true;
    cancelAnimationFrame(request);
    for (const observer of [near, seen, resize]) observer.disconnect();
    for (const leave of leaves) leave();
    paint!.dispose();
  };
};
