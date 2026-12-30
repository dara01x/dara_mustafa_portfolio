// The ride of the projects page: while the visitor scrolls, the projects drive past on a road that a cursor paints.
import { prefersCalm } from "../hero/links";
import { Glide, clamp, mix } from "../hero/helmet/motion";
import { createPaint, type Paint, type Stroke } from "./paint";
import type { Knot, Line } from "./stroke";
import { warmUp } from "./wipe";

/** The height of the line at this place, where it leads there, and its length up to it. */
const over = ({ points }: Line, x: number): [number, number, number] => {
  let [a, b] = [0, points.length - 1];
  while (b - a > 1) {
    const middle = (a + b) >> 1;
    if (points[middle][0] < x) a = middle;
    else b = middle;
  }
  const [p, q] = [points[a], points[b]];
  const k = clamp((x - p[0]) / (q[0] - p[0] || 1));
  return [mix(p[1], q[1], k), Math.atan2(q[1] - p[1], q[0] - p[0]), mix(p[2], q[2], k)];
};

/** The box is as long as the ride; its stage stays in the window meanwhile. Gives what ends it. */
export const drive = (box: HTMLElement) => {
  const stage = box.querySelector<HTMLElement>(".pp-stage")!;
  const train = stage.querySelector("ol")!;
  const items = [...train.children] as HTMLElement[];
  const cursor = stage.querySelector<SVGSVGElement>(".pp-cursor")!;
  const wide = window.matchMedia("(min-width: 1000px)"); // as in pages.css
  const calm = prefersCalm();
  const canvas = document.createElement("canvas"); // a new one each time: a used one cannot paint again
  stage.prepend(canvas);

  let paint: Paint | null = null;
  let road: Stroke | null = null;
  let [w, h] = [0, 0];
  let stops: number[] = []; // where each project stands in the middle
  let drawn = [NaN, NaN];
  const at = new Glide(0, 2.2);
  const lean = new Glide(0, 1.8);
  const come = new Glide(0, 2.2); // 0 to 1 while the stage comes into the window

  /** How far the page has been scrolled along the box: 0 at the first project, 1 at the last. */
  const long = () => Math.max(1, box.offsetHeight - h);

  const layout = () => {
    [w, h] = [stage.clientWidth, stage.clientHeight];
    drawn = [NaN, NaN];
    const places = items.map((item) => [item.offsetLeft, item.offsetLeft + item.offsetWidth]);
    stops = places.map(([a, b]) => (a + b) / 2 - w / 2);
    if (!paint || !w || !h) return;
    paint.size(w, h);
    if (road) paint.drop([road]);
    // the pictures stand on the road; between them it goes up a little
    const half = wide.matches ? clamp(h * 0.036, 20, 36) : 15;
    const rise = wide.matches ? [0.25, 0.14] : [0.16, 0.16];
    const boards = items.map((item) => item.querySelector<HTMLElement>(".pp-board")!);
    const lows = boards.map((board) => board.offsetTop + board.offsetHeight + half * 0.25);
    const knots: Knot[] = [[-w * 0.3, lows[0] + half, half]];
    places.forEach(([a, b], i) => {
      const next = places[i + 1]?.[0] ?? b + w * 0.3;
      for (const k of [0.1, 0.5, 0.9]) knots.push([mix(a, b, k), lows[i], k === 0.5 ? half * 1.08 : half]);
      knots.push([(b + next) / 2, lows[i] - boards[i].offsetHeight * rise[i % 2], half]);
    });
    knots.push([places[places.length - 1][1] + w * 0.7, lows[lows.length - 1], half]);
    road = paint.lay(knots);
  };

  const draw = (dt: number) => {
    if (!w || !stops.length) return;
    const { top } = box.getBoundingClientRect();
    const far = clamp(-top / long()) * (stops.length - 1);
    const i = Math.max(0, Math.min(Math.floor(far), stops.length - 2));
    // it slows down a little at each project
    const part = far - i;
    at.target = mix(stops[i], stops[i + 1] ?? stops[i], part - (Math.sin(part * Math.PI * 2) * 0.62) / (Math.PI * 2));
    come.target = clamp((1 - top / window.innerHeight - 0.45) / 0.5);
    if (calm || Number.isNaN(drawn[0]) || Math.abs(at.target - at.x) > w * 2.5) {
      at.jump();
      come.jump();
    } else {
      at.step(dt);
      come.step(dt);
    }
    lean.target = calm ? 0 : clamp(at.v / w / 2.2, -1, 1);
    lean.step(dt);
    const x = at.x;
    if (Math.abs(x - drawn[0]) < 0.01 && Math.abs(come.x - drawn[1]) < 0.0002 && Math.abs(lean.v) < 0.001) return;
    drawn = [x, come.x];
    train.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;
    train.style.setProperty("--lean", lean.x.toFixed(4));
    if (!paint || !road || paint.isLost()) return;
    const front = x + w * mix(-0.12, wide.matches ? 0.885 : 0.915, come.x);
    const [y, slope, length] = over(road.line, front);
    cursor.style.transform = `translate3d(${(front - x).toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${clamp(slope * 14, -12, 12).toFixed(2)}deg)`;
    paint.clear();
    paint.draw(road, { x: -x, to: length });
  };

  let [request, before] = [0, 0];
  const loop = (now: number) => {
    request = requestAnimationFrame(loop);
    draw(Math.min(now - (before || now), 60) / 1000);
    before = now;
  };
  const again = () => {
    layout();
    draw(0);
  };
  const once = () => draw(0);
  const resize = new ResizeObserver(again);
  // the brush is made, and the pictures are loaded, shortly before they are needed
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries[entries.length - 1].isIntersecting) return;
      near.disconnect();
      for (const image of train.querySelectorAll("img")) {
        image.loading = "eager";
        image.decode().catch(() => {});
      }
      try {
        paint = createPaint(canvas, again);
      } catch (error) {
        console.warn("No paint here.", error);
      }
      again();
      if (paint) box.classList.add("is-ready");
      warmUp();
    },
    { rootMargin: "100% 0px" },
  );
  const watch = new IntersectionObserver((entries) => {
    cancelAnimationFrame(request);
    before = 0;
    if (entries[entries.length - 1].isIntersecting && !calm) request = requestAnimationFrame(loop);
  });
  // with the keyboard: drives to the project whose link is reached
  const onFocus = (e: FocusEvent) => {
    const i = items.findIndex((item) => item.contains(e.target as Node));
    if (i < 0 || !(e.target as Element).matches(":focus-visible")) return;
    const top = box.getBoundingClientRect().top + window.scrollY + (long() * i) / Math.max(1, items.length - 1);
    window.scrollTo({ top, behavior: "instant" });
  };
  resize.observe(stage);
  near.observe(box);
  watch.observe(box);
  train.addEventListener("focusin", onFocus);
  if (calm) window.addEventListener("scroll", once, { passive: true });
  return () => {
    cancelAnimationFrame(request);
    window.removeEventListener("scroll", once);
    train.removeEventListener("focusin", onFocus);
    for (const observer of [resize, near, watch]) observer.disconnect();
    paint?.dispose();
    canvas.remove();
  };
};
