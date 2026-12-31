// A wide stroke of paint, from the left edge of the page to the right, behind the keyboard and the postcard.
import { prefersCalm } from "../hero/links";
import { ease } from "../hero/helmet/motion";
import { whenNear } from "../hero/helmet/build";
import { preparePaint, type Paint, type Stroke } from "./paint";

const SWEEP = 0.95; // seconds

/**
 * Paints it once, as soon as a good part of `front`, which stands before it, is seen. `also` is called with the seconds
 * since then, in every frame until `end`. Gives what ends it.
 */
export const swoosh = (canvas: HTMLCanvasElement, front: HTMLElement, end = SWEEP, also?: (t: number) => void) => {
  let paint: Paint | null = null;
  let stroke: Stroke | null = null;
  let [t, request, last] = [0, 0, 0];
  let [ready, gone] = [false, false]; // ready: the brush is there, or there is none

  const draw = () => {
    if (!paint || !stroke || paint.isLost()) return;
    paint.clear();
    if (t) paint.draw(stroke, { to: stroke.length * 1.05 * ease(t / SWEEP), full: 0.3, shift: 2600 });
  };
  /** Without a graphics card: fewer pixels while it moves, more once it stands still. */
  const size = () => paint!.size(canvas.clientWidth, canvas.clientHeight, 6e6, t && t < end ? 2.4e5 : 1.4e6);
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
    t += Math.min(now - (last || now - 16), 50) / 1000;
    last = now;
    also?.(t);
    if (paint?.slow && (first || t >= end)) size();
    draw();
    request = t < end ? requestAnimationFrame(loop) : 0;
  };
  const look = () => {
    if (!ready || front.getBoundingClientRect().top > window.innerHeight * 0.7) return;
    window.removeEventListener("scroll", look);
    if (prefersCalm()) {
      t = end;
      draw();
    } else request = requestAnimationFrame(loop);
  };

  const prepare = async () => {
    try {
      paint = await preparePaint(canvas, () => {
        stroke = null; // the graphics card had dropped it
        lay();
      });
    } catch (error) {
      console.warn("No paint here.", error);
    }
    if (gone) return paint?.dispose();
    ready = true;
    lay();
    look();
  };
  const leave = whenNear(front, "120%", prepare);
  const resize = new ResizeObserver(lay);
  resize.observe(canvas);
  window.addEventListener("scroll", look, { passive: true });
  return () => {
    gone = true;
    leave();
    cancelAnimationFrame(request);
    window.removeEventListener("scroll", look);
    resize.disconnect();
    paint?.dispose();
  };
};
