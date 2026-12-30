// The picture beside the list of all projects: each new one is brushed over the one before, quickly.
import { prefersCalm } from "../hero/links";
import { createPaint, cover, type Paint, type Picture } from "./paint";
import { ends, field, smooth } from "./painted";

const [STAGGER, SWEEP, LEAD] = [0.03, 0.27, 0.3]; // seconds, seconds, part of a stroke
const END = SWEEP + STAGGER * 5 + 0.03;

export type Peek = ReturnType<typeof createPeek>;
/** Paints into the canvas of `el`, which shows its image instead where nothing can be painted. `all` are loaded before
 * they are asked for. */
export const createPeek = (el: HTMLElement, all: string[]) => {
  const canvas = el.querySelector("canvas")!;
  const pen = canvas.getContext("2d")!;
  const before = document.createElement("canvas"); // what was there when the new picture came
  const calm = prefersCalm();
  let paint: Paint | null = null;
  let lines: ReturnType<typeof field> | null = null;
  let pictures = new Map<string, Promise<Picture | null>>();
  let [wanted, shown] = ["", ""];
  let picture: Picture | null = null;
  let [w, h, t, request, last] = [0, 0, 0, 0, 0];
  let [gone, near] = [false, false];

  const load = (src: string) => {
    if (!pictures.has(src)) pictures.set(src, paint!.picture(src));
    return pictures.get(src)!;
  };
  /** The picture at this moment of the painting. `whole`: with the orange below it, and nothing of the one before. */
  const draw = (whole: boolean) => {
    if (!paint || !lines || !picture || paint.isLost()) return;
    if (paint.slow) paint.size(w, h, 6e6, t < END ? 1.1e5 : 1.1e6);
    const { strokes, under } = lines;
    const box = cover(picture, [w * 0.045, h * 0.075, w * 0.91, h * 0.86]);
    paint.clear();
    if (whole)
      under.forEach((s, i) => {
        const { from, end } = ends(s, i);
        paint!.draw(s, { from, to: end, full: 0.6, shift: i * 700 });
      });
    // orange first, the picture right behind it
    for (const colour of [true, false])
      strokes.forEach((s, i) => {
        const { from, end } = ends(s, i);
        const head = s.length * (1 + LEAD * 1.4) * smooth((t - i * STAGGER) / SWEEP) - (colour ? 0 : s.length * LEAD);
        if (head <= 0 || (colour && t >= END)) return;
        paint!.draw(s, {
          from: colour ? Math.max(from, head - s.length * LEAD * 1.5) : from,
          to: Math.min(head, end),
          full: colour ? 0.25 : 0.6,
          shift: i * 517,
          ...(!colour && { picture, box }),
        });
      });
    const { width, height } = paint.canvas;
    if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height];
    pen.clearRect(0, 0, width, height);
    if (!whole && before.width) pen.drawImage(before, 0, 0, width, height);
    pen.drawImage(paint.canvas, 0, 0);
  };
  const loop = (now: number) => {
    t += Math.min(now - (last || now - 16), 50) / 1000;
    last = now;
    draw(!shown || t >= END);
    if (t < END) request = requestAnimationFrame(loop);
    else [shown, request] = [wanted, 0];
  };
  const start = async () => {
    const src = wanted;
    if (!paint || !near || !w || !src) return;
    const next = await load(src);
    if (gone || src !== wanted || next === picture) return;
    if (!next) return el.classList.add("is-plain");
    if (picture) {
      [before.width, before.height] = [canvas.width, canvas.height];
      before.getContext("2d")!.drawImage(canvas, 0, 0);
      shown ||= src;
    }
    [picture, t, last] = [next, calm ? END : 0, 0];
    cancelAnimationFrame(request);
    request = requestAnimationFrame(loop);
  };
  const size = () => {
    if (!paint || (el.clientWidth === w && el.clientHeight === h && lines)) return;
    [w, h] = [el.clientWidth, el.clientHeight];
    if (!w || !h) return;
    if (lines) paint.drop([...lines.strokes, ...lines.under]);
    paint.size(w, h);
    lines = field(paint, w, h, true);
    if (picture) {
      t = END;
      draw(true);
    } else void start();
  };

  try {
    paint = createPaint(document.createElement("canvas"), () => {
      // the graphics card had dropped everything
      [lines, picture, pictures] = [null, null, new Map()];
      size();
    });
  } catch (error) {
    console.warn("No paint here.", error);
  }
  if (!paint) el.classList.add("is-plain");
  const resize = new ResizeObserver(size);
  resize.observe(el);
  const come = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting || !paint) return;
      come.disconnect();
      near = true;
      await start();
      for (const src of all) if (!gone) await load(src); // one after the other, so that nothing has to wait
    },
    { rootMargin: "60% 0px" },
  );
  come.observe(el);
  return {
    show: (src: string) => {
      wanted = src;
      void start();
    },
    stop: () => {
      gone = true;
      cancelAnimationFrame(request);
      resize.disconnect();
      come.disconnect();
      paint?.dispose();
    },
  };
};
