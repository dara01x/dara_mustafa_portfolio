const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

/** Must match the media query in helmet-hero.css that puts the helmet beside the text. */
const beside = () => window.matchMedia("(min-width: 600px) and (min-aspect-ratio: 1/1)").matches;

/**
 * The helmet's own clear space: whatever the name, the text and the page margins leave free.
 * Wide windows: right of the text. Tall windows: above it. Also handed to the CSS as variables.
 */
export const measureArea = (root: HTMLElement, bar: HTMLElement, text: HTMLElement): Area => {
  const W = root.clientWidth;
  const H = root.clientHeight;
  const margin = text.offsetLeft;
  const underBar = bar.offsetHeight + 4;

  const x = beside() ? margin + text.offsetWidth + clamp(W * 0.022, 14, 44) : margin;
  const y = beside() ? Math.min(margin * 0.8, underBar) : underBar;
  const bottom = beside() ? H - margin : text.offsetTop - clamp(H * 0.026, 12, 32);

  const w = W - margin - x;
  const h = bottom - y;
  const area = { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  for (const [name, value] of Object.entries(area)) root.style.setProperty(`--area-${name}`, `${value}px`);
  return area;
};
