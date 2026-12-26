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

let cancelLast: () => void = () => {};

/**
 * Scrolls to a section. The sections load as they come into view and push the ones below them down,
 * so the position is corrected until it holds still, or until the visitor scrolls themselves.
 */
export const goToSection = (id: string) => {
  const target = document.getElementById(id);
  if (!target) return;
  cancelLast();

  const gap = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const go = () => target.scrollIntoView({ behavior: prefersCalm() ? "auto" : "smooth" });
  let lastY = -1;
  let checks = 0;
  const timer = window.setInterval(() => {
    const y = window.scrollY;
    if (y === lastY && Math.abs(target.getBoundingClientRect().top - gap) > 2) go();
    lastY = y;
    if (++checks > 20) stop();
  }, 200);
  const stop = () => {
    window.clearInterval(timer);
    ["wheel", "touchmove", "keydown"].forEach((e) => window.removeEventListener(e, stop));
  };
  ["wheel", "touchmove", "keydown"].forEach((e) => window.addEventListener(e, stop, { passive: true }));
  cancelLast = stop;
  go();
};
