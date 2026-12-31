// The wheel of skills turns while the page scrolls, and is painted as far as it has turned.
import { prefersCalm } from "../hero/links";
import { Spring, clamp, mix } from "../hero/helmet/motion";
import { whenNear } from "../hero/helmet/build";
import { preparePaint, type Paint, type Stroke } from "./paint";
import type { Knot } from "./stroke";

const SIGHT = 62; // degrees up and down from the needle; what is further away is not there at all

/**
 * `way` is as long as the turning takes and holds the wheel, which stays in the window. places: where the tools stand,
 * `turn` degrees for each step. `show` is told which one the needle points at. Gives what ends it.
 */
export const turnWheel = (way: HTMLElement, places: number[], turn: number, show: (i: number) => void) => {
  const wheel = way.firstElementChild as HTMLElement;
  const canvas = wheel.querySelector("canvas")!;
  const rim = wheel.querySelector("i")!;
  const list = wheel.querySelector("ul")!;
  const items = [...list.children] as HTMLElement[];
  const calm = prefersCalm();
  const hand = new Spring(0, 5);
  let paint: Paint | null = null;
  let stroke: Stroke | null = null;
  let [request, last, at, still, was] = [0, 0, 0, 1, 0];
  let moving = false;
  let gone = false;

  const size = () => paint!.size(wheel.clientWidth, wheel.clientHeight, 4e6, moving ? 1.6e5 : 8e5);
  const draw = () => {
    list.style.transform = `rotate(${(-hand.x * turn).toFixed(3)}deg)`;
    items.forEach((li, i) => {
      const display = Math.abs(places[i] - hand.x) * turn < SIGHT ? "" : "none";
      if (li.style.display !== display) li.style.display = display;
    });
    if (!paint || !stroke || paint.isLost()) return;
    const degree = stroke.length / 180;
    paint.clear();
    // from the first tool to the needle; the paint turns with the wheel
    paint.draw(stroke, { from: Math.max(20, 90 - (hand.x + 0.6) * turn) * degree, to: 90.4 * degree, full: 0.42, shift: hand.x * turn * degree });
  };
  const lay = () => {
    if (!paint || !wheel.clientWidth) return;
    size();
    if (stroke) paint.drop([stroke]);
    // along the middle of the rim, from its top to its bottom
    const band = rim.clientLeft;
    const r = (rim.offsetWidth - band) / 2;
    const [x, y] = [rim.offsetLeft + rim.offsetWidth / 2, wheel.clientHeight / 2];
    const knots = Array.from({ length: 25 }, (_, i): Knot => {
      const a = (i / 24) * Math.PI;
      return [x + Math.sin(a) * r, y - Math.cos(a) * r, band / 2];
    });
    stroke = paint.lay(knots, band * 8.7);
    draw();
  };

  const loop = (now: number) => {
    const dt = Math.min(now - (last || now - 16), 50) / 1000;
    last = now;
    // how far it is scrolled, in tools
    let p = clamp((-way.getBoundingClientRect().top / (way.offsetHeight - wheel.offsetHeight)) * (places.length - 1), 0, places.length - 1);
    // it follows the finger, and once that rests it stands exactly at a tool
    still = Math.abs(p - was) < 0.001 ? still + dt : 0;
    was = p;
    const nearest = Math.round(p);
    if (still > 0.09) p = nearest;
    const i = Math.min(places.length - 2, Math.floor(p));
    hand.target = mix(places[i], places[i + 1], p - i);
    hand.step(dt);
    const rests = still > 0.09 && (calm || Math.abs(hand.x - hand.target) < 0.004);
    if (rests || calm) hand.jump();
    if (nearest !== at) show((at = nearest));
    if (paint?.slow && moving === rests) {
      moving = !rests;
      size();
    }
    draw();
    request = rests ? 0 : requestAnimationFrame(loop);
  };
  const wake = () => {
    if (request) return;
    last = 0;
    still = 0;
    request = requestAnimationFrame(loop);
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
    lay();
    wake();
  };
  const leave = whenNear(way, "120%", prepare);
  const resize = new ResizeObserver(() => {
    lay();
    wake();
  });
  resize.observe(wheel);
  // it follows the scrolling only while it can be seen
  const seen = new IntersectionObserver(([{ isIntersecting }]) => {
    if (isIntersecting) window.addEventListener("scroll", wake, { passive: true });
    else window.removeEventListener("scroll", wake);
    wake();
  });
  seen.observe(way);
  return () => {
    gone = true;
    leave();
    cancelAnimationFrame(request);
    window.removeEventListener("scroll", wake);
    for (const observer of [resize, seen]) observer.disconnect();
    paint?.dispose();
  };
};
