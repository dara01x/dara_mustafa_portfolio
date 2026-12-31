// The road of the experience page: a cursor paints it past every job while the visitor scrolls, up to the finish line.
import { prefersCalm } from "../hero/links";
import { Glide, Spring, clamp, mix } from "../hero/helmet/motion";
import { whenNear } from "../hero/helmet/build";
import { prepareStroke, trace, type Knot, type Line, type Stroke } from "./stroke";

/** Always the same "random" numbers. */
const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** The last point for which this value (0: x, 1: y, 2: length) is smaller. */
const find = (points: Line["points"], value: 1 | 2, goal: number) => {
  let [a, b] = [0, points.length - 1];
  while (b - a > 1) {
    const middle = (a + b) >> 1;
    if (points[middle][value] < goal) a = middle;
    else b = middle;
  }
  return a;
};
/** The point of the line after this many pixels, and where the line leads there: 0 = down. */
const along = ({ points }: Line, far: number): [number, number, number] => {
  const i = find(points, 2, far);
  const [a, b] = [points[i], points[i + 1]];
  const k = (far - a[2]) / (b[2] - a[2] || 1);
  const [c, d] = [points[Math.max(0, i - 2)], points[Math.min(points.length - 1, i + 3)]];
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(c[0] - d[0], d[1] - c[1])];
};

/** Fills the box, which lies behind the jobs of its section. Gives what ends it. */
export const drive = (box: HTMLElement) => {
  const section = box.parentElement!;
  const jobs = [...section.querySelectorAll<HTMLElement>(":scope > ol > li")];
  const [ahead, drops] = [box.querySelector("path")!, box.querySelector("g")!];
  const cursor = box.querySelector<SVGSVGElement>(".pp-cursor")!;
  const finish = box.querySelector<HTMLElement>(".pp-finish")!;
  const wide = window.matchMedia("(min-width: 1000px)"); // as in pages.css
  const calm = prefersCalm();
  const canvas = document.createElement("canvas"); // a new one each time: a used one cannot paint again
  drops.parentElement!.after(canvas);

  let stroke: Stroke | null = null;
  let line: Line | null = null;
  let flecks: { el: SVGCircleElement; at: number; on: boolean }[] = [];
  let [left, step] = [0, 1]; // where the canvas stands, and how far it moves at once
  let drawn = [-1, 0]; // the length that is painted, and the top of the canvas
  let ready = false;
  let gone = false;
  const at = new Glide(0, 1.5); // the length that is painted
  const nod = new Spring(0, 3);

  /** One line past all the jobs: beside them on phones, else through the empty half of each row. */
  const plan = (): Knot[] => {
    const from = section.getBoundingClientRect();
    const rows = jobs.map((job) => job.getBoundingClientRect());
    const end = finish.getBoundingClientRect().top - from.top;
    if (!wide.matches) {
      const knots = rows.flatMap(({ top, height }, i): Knot[] => [
        [i % 2 ? 40 : 58, top - from.top + height * 0.2, 9],
        [i % 2 ? 38 : 60, top - from.top + height * 0.62, 9],
      ]);
      return [[48, rows[0].top - from.top - 78, 7], ...knots, [48, end, 7]];
    }
    const gap = parseFloat(getComputedStyle(jobs[0]).columnGap) || 0;
    const middle = rows[0].left - from.left + rows[0].width / 2;
    const knots = rows.flatMap(({ top, height, width }, i): Knot[] => {
      const side = i % 2 ? -1 : 1;
      const x = middle + side * (width + gap) * 0.25;
      const start = top - from.top - 35; // the cursor hangs below the road, so the road crosses a little higher
      return [0.24, 0.5, 0.78].map((k) => [x + (k === 0.5 ? side * width * 0.045 : 0), start + height * k, k === 0.5 ? 22 : 19]);
    });
    return [[middle, rows[0].top - from.top - window.innerHeight * 0.17, 15], ...knots, [middle, end, 15]];
  };

  const layout = () => {
    const knots = plan();
    const half = wide.matches ? 19 : 9;
    line = trace(knots);
    ahead.setAttribute(
      "d",
      line.points
        .filter((_, i) => i % 3 === 0)
        .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(""),
    );
    // drops of paint beside the road
    const count = Math.round(line.length / 100);
    flecks = Array.from({ length: count }, (_, i) => {
      const far = ((i + chance(i)) / count) * line!.length;
      const [x, y, turn] = along(line!, far);
      const away = (chance(i + 90) < 0.5 ? -1 : 1) * half * (1.5 + chance(i + 40) ** 2 * (wide.matches ? 2.4 : 0.9));
      const el = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      el.setAttribute("cx", (x + Math.cos(turn) * away).toFixed(1));
      el.setAttribute("cy", (y + Math.sin(turn) * away).toFixed(1));
      el.setAttribute("r", (wide.matches ? 1.3 + chance(i + 7) ** 3 * 5 : 0.9 + chance(i + 7) ** 3 * 2).toFixed(1));
      return { el, at: far, on: false };
    });
    drops.replaceChildren(...flecks.map((fleck) => fleck.el));
    drawn = [-1, 0];
    if (!stroke) return;
    // only as wide as the road and a little taller than the window: it moves along in steps, so there is less to paint
    const xs = knots.map(([x]) => x);
    left = Math.max(0, Math.floor(Math.min(...xs) - half * 3));
    const [width, height] = [Math.ceil(Math.max(...xs) + half * 3) - left, Math.ceil(window.innerHeight * 1.5)];
    step = height / 6;
    canvas.style.left = `${left}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const most = stroke.slow ? 1.6e6 : 8e6;
    stroke.lay(line, width, height, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(most / (width * height))), wide.matches ? 900 : 420);
  };

  const draw = (dt: number) => {
    if (!line) return;
    const { top, height } = section.getBoundingClientRect();
    const view = window.innerHeight;
    // it paints in the middle of the window, and hurries over the finish line before the page ends
    const last = clamp(1 - (height - view + top) / (view * 0.55));
    const y = view * mix(wide.matches ? 0.48 : 0.4, 1, last * last * (3 - 2 * last)) - top;
    const goal = calm ? line.length : line.points[find(line.points, 1, y) + 1][2];
    at.target = goal;
    if (calm || !ready || Math.abs(goal - at.x) > view * 1.5) {
      // after a jump to another place it only drives the last bit
      if (!calm) at.target = clamp(goal - Math.sign(goal - at.x) * 260, 0, line.length);
      at.jump();
      at.target = goal;
      ready = true;
    }
    const far = clamp(at.step(dt), 0, line.length);
    const [x, tip, turn] = along(line, far);
    nod.target = clamp((turn - along(line, Math.min(far + 100, line.length))[2]) * 0.28, -0.12, 0.12);
    if (calm) nod.jump();
    cursor.style.transform = `translate3d(${x.toFixed(2)}px, ${(tip + 6).toFixed(2)}px, 0) rotate(${nod.step(dt).toFixed(4)}rad)`;
    for (const fleck of flecks) {
      const on = fleck.at < far - 14;
      if (on !== fleck.on) fleck.el.classList.toggle("is-on", (fleck.on = on));
    }
    const corner = Math.round((Math.floor(-top / step) - 0.5) * step);
    if (stroke && (Math.abs(far - drawn[0]) > 0.05 || corner !== drawn[1])) {
      if (corner !== drawn[1]) canvas.style.transform = `translateY(${corner}px)`;
      stroke.draw(far, left, corner);
      drawn = [far, corner];
    }
  };

  let [request, before] = [0, 0];
  const loop = (now: number) => {
    request = requestAnimationFrame(loop);
    draw(Math.min(now - (before || now), 100) / 1000);
    before = now;
  };
  const once = () => draw(0);
  const again = () => {
    layout();
    draw(0);
  };
  const resize = new ResizeObserver(() => line && again());
  // the brush is made shortly before it is needed
  const prepare = async () => {
    again();
    try {
      stroke = await prepareStroke(canvas, again);
    } catch (error) {
      console.warn("No paint here.", error);
    }
    if (gone) return stroke?.dispose();
    again();
    box.classList.add("is-ready");
  };
  const leave = whenNear(section, "100%", prepare);
  const watch = new IntersectionObserver((entries) => {
    cancelAnimationFrame(request);
    before = 0;
    if (entries[entries.length - 1].isIntersecting && !calm) request = requestAnimationFrame(loop);
  });
  resize.observe(section);
  watch.observe(section);
  if (calm) window.addEventListener("scroll", once, { passive: true });
  return () => {
    gone = true;
    leave();
    cancelAnimationFrame(request);
    window.removeEventListener("scroll", once);
    for (const observer of [resize, watch]) observer.disconnect();
    stroke?.dispose();
    canvas.remove();
  };
};
