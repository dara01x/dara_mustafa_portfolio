/**
 * The outline of a board of this size, as an SVG path: a tab for the title at the top left, whose end is slanted, three
 * racing stripes after it (as many as fit), and round corners. `title`: where the title ends; `top`: the height of the tab.
 */
export const boardShape = (w: number, h: number, title: number, top: number) => {
  const tab = title + top * 0.3;
  const lean = top * 0.62; // how far the slant goes to the side
  const round = Math.min(24, w * 0.045);
  const soft = Math.min(round * 0.7, top * 0.34); // the corners of the slant
  const slant = Math.hypot(lean, top);
  const [sx, sy] = [(lean / slant) * soft, (top / slant) * soft];
  const board = [
    `M0 ${round}Q0 0 ${round} 0`,
    `H${tab - soft}Q${tab} 0 ${tab + sx} ${sy}`,
    `L${tab + lean - sx} ${top - sy}Q${tab + lean} ${top} ${tab + lean + soft} ${top}`,
    `H${w - round}Q${w} ${top} ${w} ${top + round}`,
    `V${h - round}Q${w} ${h} ${w - round} ${h}`,
    `H${round}Q0 ${h} 0 ${h - round}Z`,
  ];
  const [gap, high] = [top * 0.2, top * 0.8];
  let x = tab + gap;
  const stripes = [0.62, 0.36, 0.16].map((wide) => {
    const [from, to] = [x, x + top * wide];
    x = to + gap;
    if (to + high * 0.62 > w) return "";
    return `M${from} 0H${to}L${to + high * 0.62} ${high}H${from + high * 0.62}Z`;
  });
  return [...board, ...stripes].join("");
};
