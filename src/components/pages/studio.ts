// One hidden 3D canvas draws the robot for all the pages below the hero, so there is only one model to load and to keep
// in memory. Everything that shows a part of it (stage.ts, faces.ts) joins here and is called for each frame.
import { prefersCalm } from "../hero/links";
import { mix } from "../hero/helmet/motion";
import { hero } from "../hero/helmet/shape";
import { createPainter, type Frame, type Painter, type Place } from "../hero/helmet/painter";

export interface Drawing {
  box: HTMLElement;
  /** The box has a new size, or the robot is ready now. */
  layout: () => void;
  /** One frame, this many seconds after the last one. True: something of it was never drawn yet. */
  draw: (dt: number) => boolean | void;
  /** For visitors who prefer no movement: the finished picture, at once. */
  still: () => void;
}

export const studio = {
  painter: null as Painter | null,
  time: 0, // in seconds
  quality: 1, // goes down on computers that cannot keep up
  cursor: null as { x: number; y: number } | null, // in the window; null while nobody points
};
/** Without a graphics card movement needs fewer pixels; a still picture does not. */
export const thrifty = () => !!studio.painter?.slow && !prefersCalm();

const drawings = new Set<Drawing>();
const seen = new Set<Drawing>(); // the ones in the window
let canvas: HTMLCanvasElement;
let loading: Promise<void> | null = null;
let request = 0;
let last = 0;
let late = 0;

const NEVER: [number, number] = [1e5, 2e5];
const stand: Place = { w: 1, h: 1, x: 0, y: 0, r: 1, half: 1, shade: NEVER, sink: NEVER };
/**
 * Draws the robot in the middle of a square of `side` CSS pixels, with `density` real pixels for each of them. It fades
 * out between the two heights of `sink`. Gives the canvas, with the picture in its top left corner, and the real density.
 */
export const shoot = (frame: Frame, side: number, density: number, sink = NEVER): [HTMLCanvasElement, number] => {
  const painter = studio.painter!;
  painter.resize(Object.assign(stand, { w: side, h: side, x: side / 2, y: side / 2, half: side / 2, sink: NEVER }), density);
  stand.sink = sink;
  painter.draw(frame);
  return [canvas, Math.round(side * density) / side];
};

const loop = (now: number) => {
  request = requestAnimationFrame(loop);
  const gap = Math.min(now - (last || now), 100);
  last = now;
  studio.time += gap / 1000;
  // too slow for smooth movement: fewer pixels
  late = mix(late, gap > 22 ? 1 : 0, 0.03);
  if (late > 0.5 && studio.quality > 0.5) {
    studio.quality *= 0.8;
    late = 0;
    for (const d of drawings) d.layout();
  }
  for (const d of seen) d.draw(gap / 1000);
};
const wake = () => {
  if (seen.size && !request && !prefersCalm()) {
    last = 0;
    request = requestAnimationFrame(loop);
  } else if (!seen.size) {
    cancelAnimationFrame(request);
    request = 0;
  }
};

/** Until the robot of the hero has flown in, or the visitor goes on. */
const heroFirst = async () => {
  await hero.ready;
  if (window.scrollY < window.innerHeight * 0.1)
    await new Promise<void>((go) => {
      const on = () => {
        window.clearTimeout(timer);
        window.removeEventListener("scroll", on);
        go();
      };
      const timer = window.setTimeout(on, 2600);
      window.addEventListener("scroll", on, { passive: true });
    });
};
const nextFrame = () => new Promise(requestAnimationFrame);

const load = () =>
  (loading ??= (async () => {
    await heroFirst();
    canvas = document.createElement("canvas");
    studio.painter = await createPainter(canvas);
    for (const d of drawings) {
      d.layout();
      // the first drawing is the slowest one: better now than when the page scrolls into view, and a piece at a time
      if (prefersCalm()) d.still();
      else while (d.draw(0)) await nextFrame();
    }
  })().catch((error) => console.warn("No 3D here.", error)));

const onMove = (e: PointerEvent) => {
  if (e.pointerType !== "touch") studio.cursor = { x: e.clientX, y: e.clientY };
};
const onLeave = () => (studio.cursor = null);

/** From now on this is drawn whenever it is in the window. Gives what ends it. */
export const join = (drawing: Drawing) => {
  if (!drawings.size) {
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }
  drawings.add(drawing);
  const resize = new ResizeObserver(() => {
    drawing.layout();
    if (prefersCalm()) drawing.still();
    else if (seen.has(drawing)) drawing.draw(0);
  });
  resize.observe(drawing.box);
  const near = new IntersectionObserver((entries) => entries[entries.length - 1].isIntersecting && load(), { rootMargin: "150% 0px" });
  near.observe(drawing.box);
  const watch = new IntersectionObserver(
    (entries) => {
      if (entries[entries.length - 1].isIntersecting) seen.add(drawing);
      else seen.delete(drawing);
      wake();
    },
    { rootMargin: "-2px" },
  );
  watch.observe(drawing.box);
  return () => {
    drawings.delete(drawing);
    seen.delete(drawing);
    for (const observer of [resize, near, watch]) observer.disconnect();
    if (!drawings.size) {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    }
    wake();
  };
};
