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
 * Scrolls to a section. The sections load as they come into view and push the ones below them down,
 * so the position is corrected until it has held still for a second, or until the visitor does something else.
 */
export const goToSection = (id: string) => {
  const target = document.getElementById(id);
  if (!target) return;
  cancelLast();

  const gap = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const go = () => target.scrollIntoView({ behavior: prefersCalm() ? "auto" : "smooth" });
  let lastY = -1;
  let checks = 0;
  let still = 0;
  const timer = window.setInterval(() => {
    const y = window.scrollY;
    const arrived = Math.abs(target.getBoundingClientRect().top - gap) <= 2;
    if (y === lastY && !arrived) go();
    still = y === lastY && arrived ? still + 1 : 0;
    lastY = y;
    if (++checks > 25 || still > 4) stop();
  }, 200);
  const stop = () => {
    window.clearInterval(timer);
    CANCEL.forEach((e) => window.removeEventListener(e, stop));
  };
  CANCEL.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  cancelLast = stop;
  go();
};
