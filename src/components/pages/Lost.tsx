// Shown for an address that leads nowhere: a 404 whose zero is painted by the cursor of the experience page.
import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { prefersCalm } from "../hero/links";
import { clamp } from "../hero/helmet/motion";
import { Cursor } from "./Cursor";
import { createStroke, trace, type Knot, type Stroke } from "./stroke";
import "./pages.css";

const SECONDS = 1.1;
const KNOTS = 16;

/** Paints the zero into its box. Gives what ends it. */
const paintZero = (box: HTMLElement) => {
  const canvas = document.createElement("canvas"); // a new one each time: a used one cannot paint again
  box.prepend(canvas);
  const cursor = box.querySelector<SVGSVGElement>(".pp-cursor")!;
  let stroke: Stroke | null = null;
  let request = 0;
  let done = prefersCalm() ? 1 : 0;

  const paint = () => {
    const size = box.clientWidth;
    const [middle, half] = [size / 2, size * 0.078];
    // almost one turn, from the lower left, like the ring behind the robot
    const line = trace(
      Array.from({ length: KNOTS }, (_, i): Knot => {
        const turn = 2.35 + (i / (KNOTS - 1)) * 5.95;
        const far = size * (0.375 + 0.004 * Math.sin(i * 0.9));
        return [middle + Math.cos(turn) * far, middle + Math.sin(turn) * far, half * (i ? 1 : 0.75)];
      }),
    );
    stroke!.lay(line, size, size, Math.min(window.devicePixelRatio || 1, 2), size * 1.1);
    return () => {
      const end = line.length * (1 - (1 - done) ** 3);
      const [x, y] = line.points.find((point) => point[2] >= end) ?? line.points[line.points.length - 1];
      stroke!.draw(end, 0, 0);
      cursor.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    };
  };

  let draw = () => {};
  const again = () => (draw = paint())();
  try {
    stroke = createStroke(canvas, again);
  } catch (error) {
    console.warn("No paint here.", error);
  }
  if (!stroke) {
    canvas.remove(); // the plain ring stays
    return () => {};
  }
  box.classList.add("is-ready");
  const resize = new ResizeObserver(again);
  resize.observe(box);
  let start = 0;
  const loop = (now: number) => {
    done = clamp((now - (start ||= now)) / 1000 / SECONDS);
    draw();
    if (done < 1) request = requestAnimationFrame(loop);
  };
  if (!done) request = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(request);
    resize.disconnect();
    stroke?.dispose();
    canvas.remove();
    box.classList.remove("is-ready");
  };
};

export const Lost = ({ what, back, onBack }: { what: string; back: string; onBack: () => void }) => {
  const zero = useRef<HTMLSpanElement>(null);
  useEffect(() => paintZero(zero.current!), []);
  return (
    <main className="pp pp-lost">
      <div className="pp-404" aria-hidden="true">
        4
        <span ref={zero}>
          <Cursor name="Dara" />
        </span>
        4
      </div>
      <div className="pp-title">
        <h1>
          <b>{what}</b> not found<i>.</i>
        </h1>
        <p>This address doesn’t lead anywhere</p>
      </div>
      <p className="pp-buttons">
        <button type="button" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> {back}
        </button>
      </p>
    </main>
  );
};
