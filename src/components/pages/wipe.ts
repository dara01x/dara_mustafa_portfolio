// The way into a project and back: wide orange strokes cover the window, and run out again on the new page.
import { prefersCalm } from "../hero/links";
import { clamp } from "../hero/helmet/motion";
import { compiled } from "../hero/helmet/build";
import { createPaint, rows, startPaint, type Paint } from "./paint";
import "./pages.css";

const [ROWS, COVER, HOLD, OUT] = [5, 0.36, 0.07, 0.42]; // seconds
/** Kept from page to page, so that the paint is there at once. */
let canvas: HTMLCanvasElement | undefined;
let paint: Paint | null | undefined;
let finish = () => {};
let busy = false;

/** Makes the brush, before it is needed. */
export const warmUp = () => {
  if (canvas || prefersCalm()) return;
  canvas = document.createElement("canvas");
  canvas.className = "pp-wipe";
  canvas.setAttribute("aria-hidden", "true");
  const started = startPaint(canvas);
  finish = () => {
    if (paint !== undefined) return;
    try {
      paint = createPaint(canvas!, () => {}, started);
    } catch (error) {
      console.warn("No paint here.", error);
      paint = null;
    }
    if (paint) document.body.append(canvas!);
  };
  if (started) void compiled(started.g, started.brush.program).then(finish);
};

/** Covers the window with paint, changes the page below, and uncovers it. */
export const paintOver = (change: () => void) => {
  if (busy) return;
  warmUp();
  finish(); // in case it is needed right away
  if (!paint || paint.isLost() || prefersCalm()) return change();
  busy = true;
  const p = paint;
  const { canvas } = p;
  canvas.classList.add("is-on");
  const [w, h] = [canvas.offsetWidth, canvas.offsetHeight];
  p.size(w, h, 4e6, 1.5e5);
  const strokes = rows(p, [0, -h * 0.1, w, h * 1.2], ROWS, { slant: 0.09, over: 0.9, out: w * 0.2 + 60, unit: Math.max(420, w * 0.6) });
  let [start, changed] = [0, 0];
  const each = (t: number, long: number, i: number) => {
    const k = clamp((t - i * 0.028) / (long - (ROWS - 1) * 0.028));
    return k * k * (3 - 2 * k);
  };
  const frame = (now: number) => {
    start ||= now;
    const t = (now - start) / 1000;
    // the new page may need a moment: the paint only runs out once it is there
    if (start && !changed && t >= COVER + 0.02) {
      changed = -1;
      change();
    } else if (changed < 0) changed = now;
    const out = changed > 0 ? (now - changed) / 1000 - HOLD : 0;
    p.clear();
    if (out > OUT || p.isLost()) {
      p.drop(strokes);
      canvas.classList.remove("is-on");
      busy = false;
      if (!changed) change();
      return;
    }
    strokes.forEach((s, i) =>
      p.draw(s, { to: each(t, COVER, i) * s.length * 1.1, from: out > 0 ? each(out, OUT, i) * s.length * 1.1 : undefined, full: 0.6, shift: i * 611 }),
    );
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
