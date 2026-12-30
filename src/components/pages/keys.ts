// The keyboard: a wide stroke of paint goes behind it, and once a light runs over its keys.
import { prefersCalm } from "../hero/links";
import { ease } from "../hero/helmet/motion";
import { createPaint, type Paint, type Stroke } from "./paint";

const SWEEP = 0.95; // seconds for the stroke
const LIGHT = { from: 0.5, takes: 0.95, wide: 0.13 };
const END = LIGHT.from + LIGHT.takes * (1 + LIGHT.wide);

/** `box` holds the canvas and the keyboard. Gives what ends it. */
export const switchOn = (box: HTMLElement) => {
  const canvas = box.querySelector("canvas")!;
  const board = box.querySelector<HTMLElement>(".pp-keys")!;
  const keys = [...board.querySelectorAll<HTMLElement>("li[data-key]")];
  let paint: Paint | null = null;
  let stroke: Stroke | null = null;
  /** Where each key is on the way of the light, 0 to 1. */
  let along: number[] = [];
  let [t, request, last] = [0, 0, 0];

  const draw = () => {
    if (!paint || !stroke || paint.isLost()) return;
    paint.clear();
    if (t) paint.draw(stroke, { to: stroke.length * 1.05 * ease(t / SWEEP), full: 0.3, shift: 2600 });
  };
  /** Without a graphics card: fewer pixels while it moves, more once it stands still. */
  const size = () => paint!.size(canvas.clientWidth, canvas.clientHeight, 6e6, t && t < END ? 2.4e5 : 1.4e6);
  const lay = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!paint || !w) return;
    size();
    if (stroke) paint.drop([stroke]);
    const half = h * 0.3;
    stroke = paint.lay(
      [
        [-80, h * 0.68, half],
        [w * 0.3, h * 0.55, half],
        [w * 0.7, h * 0.45, half],
        [w + 80, h * 0.33, half],
      ],
      half * 7,
    );
    draw();
  };
  const loop = (now: number) => {
    const first = !t;
    if (first) along = keys.map((li) => (li.offsetLeft + li.offsetTop * 0.35) / (board.offsetWidth * 1.08));
    t += Math.min(now - (last || now - 16), 50) / 1000;
    last = now;
    const front = (t - LIGHT.from) / LIGHT.takes;
    keys.forEach((li, i) => {
      li.firstElementChild!.classList.toggle("is-lit", t < END && front > along[i] && front < along[i] + LIGHT.wide);
    });
    if (paint?.slow && (first || t >= END)) size();
    draw();
    request = t < END ? requestAnimationFrame(loop) : 0;
  };
  /** Starts as soon as a good part of the keyboard is seen. */
  const look = () => {
    if (board.getBoundingClientRect().top > window.innerHeight * 0.7) return;
    window.removeEventListener("scroll", look);
    if (prefersCalm()) {
      t = END;
      draw();
    } else request = requestAnimationFrame(loop);
  };

  try {
    paint = createPaint(canvas, () => {
      stroke = null; // the graphics card had dropped it
      lay();
    });
  } catch (error) {
    console.warn("No paint here.", error);
  }
  const resize = new ResizeObserver(lay);
  resize.observe(canvas);
  window.addEventListener("scroll", look, { passive: true });
  look();
  return () => {
    cancelAnimationFrame(request);
    window.removeEventListener("scroll", look);
    resize.disconnect();
    paint?.dispose();
  };
};
