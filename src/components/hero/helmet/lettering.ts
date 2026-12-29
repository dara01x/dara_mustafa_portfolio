// The text in the middle is alive too: the name comes out of the falling code, its letters react to the cursor and to
// the waves of the dial, and the end of "I build ..." keeps changing. What a pulled letter looks like is up to the CSS:
// each one gets --p, which is 0 at rest and 1 under the cursor. Titles without such a sentence can have the letters alone.
import { prefersCalm } from "../links";
import { Spring, clamp } from "./motion";

const CODE = "{}()<>[]/=;:+*#$&%01";
const any = () => CODE[Math.floor(Math.random() * CODE.length)];

interface Letter {
  el: HTMLElement;
  char: string;
  x: number; // its middle, at rest
  y: number;
  pull: Spring;
  until: number; // it shows code until then
  next: number; // when that code changes
  kick: number; // when a wave reaches it
}

export const createLettering = ({ root, name, word, words }: { root: HTMLElement; name: HTMLElement; word?: HTMLElement; words?: string[] }) => {
  if (prefersCalm()) return { dispose: () => undefined };
  const control = new AbortController();
  const { signal } = control;
  const letters: Letter[] = [...name.querySelectorAll<HTMLElement>("[data-letter]")].map((el, i) => ({
    el,
    char: el.dataset.letter!,
    x: 0,
    y: 0,
    pull: new Spring(0, 2.6, 0.72),
    until: performance.now() + 420 + i * 75,
    next: 0,
    kick: Infinity,
  }));
  let mouse: { x: number; y: number } | null = null;
  let size = 60;
  /** Where the letters stand when nothing pulls at them. */
  const measure = () => {
    const held = letters.map((l) => l.el.style.getPropertyValue("--p"));
    for (const l of letters) l.el.style.setProperty("--p", "0");
    const from = root.getBoundingClientRect();
    for (const l of letters) {
      const box = l.el.getBoundingClientRect();
      l.x = box.left + box.width / 2 - from.left;
      l.y = box.top + box.height / 2 - from.top;
    }
    size = parseFloat(getComputedStyle(name).fontSize);
    letters.forEach((l, i) => l.el.style.setProperty("--p", held[i] || "0"));
    wake();
  };

  let request = 0;
  let last = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    let busy = false;
    const wants = letters.map((l) => {
      if (!mouse) return 0;
      const dx = (mouse.x - l.x) / (size * 1.25);
      const dy = (mouse.y - l.y) / (size * 0.95);
      return Math.exp(-dx * dx - dy * dy);
    });
    letters.forEach((l, i) => {
      if (now > l.kick) {
        l.pull.v += 7;
        l.kick = Infinity;
      }
      if (l.until > now) {
        busy = true;
        if (now > l.next) {
          l.next = now + 55;
          l.el.textContent = any();
          l.el.classList.add("is-code");
        }
      } else if (l.next) {
        l.next = 0;
        l.el.textContent = l.char;
        l.el.classList.remove("is-code");
      }
      l.pull.target = wants[i];
      const p = l.pull.step(dt);
      l.el.style.setProperty("--p", clamp(p, -0.3, 1.25).toFixed(3));
      if (Math.abs(p - l.pull.target) + Math.abs(l.pull.v) > 0.004 || l.kick < Infinity) busy = true;
    });
    request = busy ? requestAnimationFrame(loop) : 0;
    if (!busy) last = 0;
  };
  const wake = () => {
    request ||= requestAnimationFrame(loop);
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      const from = root.getBoundingClientRect();
      const [x, y] = [e.clientX - from.left, e.clientY - from.top];
      const near = letters.length && Math.abs(y - letters[0].y) < size * 2.6;
      if (!near && !mouse) return;
      mouse = near ? { x, y } : null;
      wake();
    },
    { passive: true, signal },
  );
  // a wave runs from the robot through the page: the letters feel it one after the other
  root.addEventListener(
    "wave",
    () => {
      const middle = root.clientWidth / 2;
      for (const l of letters) l.kick = performance.now() + 260 + Math.abs(l.x - middle) * 0.9;
      wake();
    },
    { signal },
  );
  const resize = new ResizeObserver(measure);
  resize.observe(name);
  resize.observe(root);
  document.fonts.ready.then(() => !signal.aborted && measure());

  const stop = () => {
    control.abort();
    resize.disconnect();
    cancelAnimationFrame(request);
  };
  if (!word || !words) return { dispose: stop };

  // ---- "I build ..."
  let turn = 0;
  let timer = 0;
  const ruler = document.createElement("span");
  ruler.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
  root.append(ruler);
  const fit = (text: string) => {
    const style = getComputedStyle(word);
    for (const key of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch", "letterSpacing"] as const) ruler.style[key] = style[key];
    ruler.textContent = text;
    word.style.width = `${Math.ceil(ruler.getBoundingClientRect().width) + 1}px`;
  };
  const spell = (text: string, step: number) => {
    const done = Math.floor(step);
    word.textContent = text.slice(0, done) + [...text.slice(done, done + 4)].map((c) => (c === " " ? " " : any())).join("");
    if (done >= text.length) {
      word.textContent = text;
      timer = window.setTimeout(next, 2300);
    } else timer = window.setTimeout(() => spell(text, step + 0.8), 42);
  };
  const next = () => {
    if (document.hidden || root.getBoundingClientRect().bottom < 0) {
      timer = window.setTimeout(next, 800);
      return;
    }
    const text = words[turn++ % words.length];
    fit(text);
    spell(text, 0);
  };
  timer = window.setTimeout(next, 900);

  return {
    dispose: () => {
      stop();
      window.clearTimeout(timer);
      ruler.remove();
    },
  };
};
