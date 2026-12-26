import { Spring, clamp } from "./helmet/motion";

/** The menu. Each page of the portfolio belongs to a part of the helmet. */
export const helmetLinks = [
  { id: "projects", name: "Projects", part: "The eyes" },
  { id: "about", name: "About", part: "The mind" },
  { id: "experience", name: "Experience", part: "The memory" },
  { id: "skills", name: "Skills", part: "The gears" },
  { id: "clients", name: "Clients", part: "The ears" },
  { id: "contact", name: "Contact", part: "The voice" },
] as const;

export const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CANCEL = ["wheel", "touchmove", "keydown", "pointerdown"];
let cancelLast: () => void = () => {};

/**
 * Glides to a section. The sections load as they come into view and push the ones below them down, so it aims for
 * where the section is right now in every frame, until it has stood still there for a moment or the visitor takes over.
 */
export const goToSection = (id: string) => {
  const target = document.getElementById(id);
  if (!target) return;
  cancelLast();

  const gap = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const calm = prefersCalm();
  const glide = new Spring(0, 1.15);
  const start = performance.now();
  let last = start;
  let stillSince = start;
  let request = 0;
  const step = (now: number) => {
    const before = window.scrollY;
    const away = target.getBoundingClientRect().top - gap;
    glide.x = -away;
    glide.target = 0;
    if (calm) glide.jump();
    else glide.step(clamp((now - last) / 1000, 0.001, 0.05));
    last = now;
    const near = Math.abs(away) < 1.5;
    const move = near ? away : away + glide.x;
    // at least a pixel at a time: browsers round smaller steps away
    window.scrollTo({ top: before + (near || Math.abs(move) >= 1 ? move : Math.sign(away)), behavior: "instant" });
    // also still when the page ends before the section can reach the top
    if (!near && Math.abs(window.scrollY - before) > 0.4) stillSince = now;
    if (now - stillSince > 1000 || now - start > 12000) return stop();
    request = requestAnimationFrame(step);
  };
  const stop = () => {
    cancelAnimationFrame(request);
    CANCEL.forEach((e) => window.removeEventListener(e, stop));
  };
  CANCEL.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  cancelLast = stop;
  request = requestAnimationFrame(step);
};
