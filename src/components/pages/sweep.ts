// The wall of logos: a stroke of paint passes along each row and leaves the logos behind. Then the brush is put away.
import { prefersCalm } from "../hero/links";
import { ease } from "../hero/helmet/motion";
import { preparePaint, type Paint, type Stroke } from "./paint";

const SWEEP = 1.15; // seconds for one row
const GAP = 0.16; // the next row starts this much later
const LEAD = 0.42; // how long the stroke is, compared with the row

interface Row {
  items: HTMLElement[];
  /** The middle of each logo along the stroke. */
  mids: number[];
  top: number;
  stroke: Stroke;
  t: number;
}

/** `box` holds the canvas and the list. Gives what ends it. */
export const paintWall = (box: HTMLElement) => {
  const canvas = box.querySelector("canvas")!;
  const items = [...box.querySelectorAll("li")];
  // where nothing can be pointed at, the client in the middle of the window is marked
  const marks = !window.matchMedia("(hover: hover)").matches;
  let paint: Paint | null = null;
  let rows: Row[] = [];
  let [request, last] = [0, 0];
  let gone = false;

  /** Everything is there: from now on it is a plain list. */
  const finish = () => {
    box.classList.add("is-done");
    for (const li of items) li.classList.remove("is-wet");
    paint?.dispose();
    paint = null;
    rows = [];
  };
  const lay = () => {
    if (!paint || !canvas.clientWidth) return;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    paint.size(w, h, 6e6, 3.4e5);
    paint.drop(rows.map(({ stroke }) => stroke));
    const lines = new Map<number, HTMLElement[]>();
    for (const li of items) lines.set(li.offsetTop, [...(lines.get(li.offsetTop) ?? []), li]);
    rows = [...lines].map(([, items]) => {
      const logo = items[0].firstElementChild as HTMLElement;
      const [top, half] = [items[0].offsetTop + logo.offsetTop, logo.offsetHeight / 2];
      const y = top + half;
      const stroke = paint!.lay(
        [
          [-30, y + half * 0.2, half],
          [w * 0.35, y - half * 0.05, half],
          [w * 0.7, y + half * 0.05, half],
          [w + 30, y - half * 0.18, half],
        ],
        half * 7,
      );
      const mids = items.map((li) => ((li.offsetLeft + li.offsetWidth / 2 - canvas.offsetLeft) / w) * stroke.length);
      return { items, mids, top, stroke, t: items.every((li) => li.classList.contains("is-in")) ? SWEEP : 0 };
    });
  };
  /** One step of the painting. False: nothing moves. */
  const sweep = (dt: number) => {
    if (!paint) return false;
    if (paint.isLost()) {
      finish();
      return false;
    }
    const low = window.innerHeight * 0.86 - box.getBoundingClientRect().top;
    let busy = false;
    rows.forEach((row, i) => {
      if (row.t >= SWEEP || row.top > low || (i && rows[i - 1].t < GAP)) return;
      row.t += dt;
      busy = true;
    });
    if (!busy) return false;
    paint.clear();
    rows.forEach(({ items, mids, stroke, t }, i) => {
      if (!t) return;
      const head = ease(t / SWEEP) * (1 + LEAD) * stroke.length;
      const tail = head - LEAD * stroke.length;
      if (t < SWEEP) paint!.draw(stroke, { from: tail, to: head, full: 0.45, shift: i * 900 });
      items.forEach((li, k) => {
        if (head > mids[k]) li.classList.add("is-in");
        li.classList.toggle("is-wet", t < SWEEP && head > mids[k] && tail < mids[k]);
      });
    });
    if (rows.every(({ t }) => t >= SWEEP)) finish();
    return true;
  };
  const mark = () => {
    const middle = window.innerHeight / 2;
    // of the row in the middle, one after the other from left to right
    const row = items.filter((li) => {
      const { top, bottom } = li.getBoundingClientRect();
      return top <= middle && bottom > middle;
    });
    let one: HTMLElement | undefined;
    if (row.length) {
      const { top, height } = row[0].getBoundingClientRect();
      one = row[Math.floor(((middle - top) / height) * row.length)];
    }
    for (const li of items) li.classList.toggle("is-on", li === one);
  };

  const loop = (now: number) => {
    const busy = sweep(Math.min(now - (last || now), 50) / 1000);
    if (marks) mark();
    last = now;
    request = busy ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (request) return;
    last = 0;
    request = requestAnimationFrame(loop);
  };

  const prepare = async () => {
    try {
      paint = await preparePaint(canvas, lay);
    } catch (error) {
      console.warn("No paint here.", error);
    }
    if (gone) return paint?.dispose();
    if (!paint) return finish();
    lay();
    wake();
  };
  if (prefersCalm()) finish();
  else void prepare();
  const resize = new ResizeObserver(() => {
    lay();
    wake();
  });
  resize.observe(box);
  // it follows the scrolling only while it can be seen
  const seen = new IntersectionObserver(([{ isIntersecting }]) => {
    if (isIntersecting) window.addEventListener("scroll", wake, { passive: true });
    else window.removeEventListener("scroll", wake);
    wake();
  });
  seen.observe(box);
  return () => {
    gone = true;
    cancelAnimationFrame(request);
    window.removeEventListener("scroll", wake);
    for (const observer of [resize, seen]) observer.disconnect();
    paint?.dispose();
  };
};
