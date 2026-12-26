/** The round dial that the helmet floats in: its centre and radius, and the free space around it. */
export interface Dial {
  x: number;
  y: number;
  r: number;
  left: number;
  right: number;
}

interface Pieces {
  root: HTMLElement;
  header: HTMLElement;
  text: HTMLElement;
  slider: HTMLElement;
  footer: HTMLElement;
}

const CROSSHAIR = 1.1; // the lines of the dial stick out this far

/** Must match the media query in helmet-hero.css that puts the helmet beside the text. */
export const isBeside = () => window.matchMedia("(min-width: 600px) and (min-aspect-ratio: 1/1)").matches;

/**
 * Fits the dial, with the slider under it, in the clear space that the header, text, footer and page margins leave.
 * Wide windows: right of the text. Tall windows: above it. The CSS gets the result as variables.
 */
export const measureDial = ({ root, header, text, slider, footer }: Pieces): Dial => {
  const W = root.clientWidth;
  const margin = header.offsetLeft;
  const beside = isBeside();
  const left = beside ? text.offsetLeft + text.offsetWidth + Math.max(12, W * 0.024) : margin;
  const right = W - margin;
  const top = header.offsetTop + header.offsetHeight * (beside ? 0.7 : 1);
  const bottom = (beside ? footer.offsetTop - root.clientHeight * 0.035 : text.offsetTop - Math.max(4, root.clientHeight * 0.018)) - slider.offsetHeight;

  const r = Math.max(60, Math.min((right - left) / 2, (bottom - top) / 2) / CROSSHAIR);
  const dial = { x: (left + right) / 2, y: (top + bottom) / 2, r, left, right };
  for (const name of ["x", "y", "r"] as const) root.style.setProperty(`--dial-${name}`, `${dial[name]}px`);
  return dial;
};
