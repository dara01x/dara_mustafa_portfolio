/** The round dial that the helmet floats in: its middle and radius. */
export interface Dial {
  x: number;
  y: number;
  r: number;
}

interface Pieces {
  root: HTMLElement;
  header: HTMLElement;
  name: HTMLElement;
  footer: HTMLElement;
  links: HTMLElement[];
}

/**
 * Where the links stand around the dial: which side, and how high (-1 is the top of the dial, 1 the bottom).
 * On each side the outer link is listed before the one closer to the middle.
 */
const SPOTS: { id: string; side: -1 | 1; at: number }[] = [
  { id: "about", side: -1, at: -0.93 },
  { id: "projects", side: -1, at: -0.52 },
  { id: "contact", side: -1, at: 0.78 },
  { id: "experience", side: 1, at: -0.76 },
  { id: "skills", side: 1, at: 0.9 },
  { id: "clients", side: 1, at: 0.5 },
];
const CROSSHAIR = 1.1; // the lines of the dial stick out this far
const NAME_WIDTH = 3.55; // of "Mustafa.", for a font size of 1

/** Must match the media query in helmet-hero.css that puts the name on both sides of the helmet. */
const isWide = () => window.matchMedia("(min-width: 600px) and (min-aspect-ratio: 6/5)").matches;

export interface Spot {
  /** The inner end of the link's underline, where its line starts. */
  x: number;
  y: number;
  side: -1 | 1;
}

/** Puts every link next to the dial, or above or below it where the window is narrow. Measured from the middle of the dial. */
const placeLinks = (radius: number, room: number, sizes: Map<string, { w: number; h: number }>) => {
  const spots = new Map<string, Spot>();
  const outer = new Map<string, { spot: Spot; at: number }>(); // the first link in each corner
  /** How wide the dial is next to a link whose underline stands at t. Below the middle, the top of its text comes closest. */
  const width = (t: number, down: number, h: number) => {
    const at = down > 0 ? Math.max(0, t - h / radius) : t;
    return Math.sqrt(Math.max(0, 1 - at * at)) * radius;
  };
  for (const { id, side, at } of SPOTS) {
    const { w, h } = sizes.get(id)!;
    const down = Math.sign(at);
    const free = Math.min(1, (room - w) / radius - 0.06); // how wide the dial may be next to this link
    if (room - w < 4) return null;
    const t = Math.max(Math.abs(at), (free > 0 ? Math.sqrt(1 - free * free) : 1.01) + (down > 0 && free < 1 ? h / radius : 0));
    const inner = Math.min(width(t, down, h) + radius * (down > 0 ? 0.12 : 0.22), room - w);
    const spot: Spot = { x: side * inner, y: down * t * radius, side };
    const first = outer.get(`${side}${down}`);
    if (!first) outer.set(`${side}${down}`, { spot, at: t });
    else if (first.at - t < (h + 4) / radius) {
      // too close to the outer one: that one moves outwards, and a little further in so that their lines never cross
      const moved = t + (h + 4) / radius;
      first.spot.y = down * moved * radius;
      const closest = width(moved, down, h) + radius * 0.06;
      first.spot.x = side * Math.min(Math.abs(first.spot.x), Math.max(closest, inner - radius * 0.2));
    }
    spots.set(id, spot);
  }
  return spots;
};

/**
 * Fits the dial and its links in the clear space, always in the middle of the page. Wide windows: between the two halves
 * of the name, which get what is left on the sides. Tall windows: above the name. The CSS gets the result as variables.
 */
export const measureDial = ({ root, header, name, footer, links }: Pieces) => {
  const W = root.clientWidth;
  const H = root.clientHeight;
  const margin = header.offsetLeft;
  const wide = isWide();
  const room = W / 2 - margin;
  const top = header.offsetTop + header.offsetHeight * (wide ? 0.5 : 1);
  const bottom = wide ? footer.offsetTop - H * 0.012 : name.offsetTop - Math.max(6, H * 0.03);

  const sizes = new Map(links.map((el) => [el.dataset.id!, { w: el.offsetWidth, h: el.offsetHeight }]));
  const highest = header.offsetTop + header.offsetHeight + 2;
  const plain = root.classList.contains("is-plain");
  const dial: Dial = { x: W / 2, y: 0, r: 0 };
  let spots: Map<string, Spot> | null = null;
  // the largest dial that fits together with its links
  for (let r = Math.min(wide ? W * 0.235 : room, (bottom - top) / 2) / CROSSHAIR; ; r *= 0.985) {
    spots = plain ? null : placeLinks(r, room, sizes);
    let first = top + r * CROSSHAIR;
    let below = r * CROSSHAIR;
    spots?.forEach((spot, id) => {
      first = Math.max(first, highest + sizes.get(id)!.h - spot.y);
      below = Math.max(below, spot.y + 4);
    });
    dial.r = r;
    dial.y = (first + bottom - below) / 2;
    if ((first <= bottom - below + 1 && (spots || plain)) || r < 45) break;
  }
  let reach = dial.r * 1.15; // the drawing covers the dial and every line
  spots?.forEach((spot) => {
    reach = Math.max(reach, Math.abs(spot.x) + 4, Math.abs(spot.y) + 4);
    spot.x += dial.x;
    spot.y += dial.y;
  });
  if (wide) {
    const side = room - dial.r * CROSSHAIR - Math.max(12, W * 0.016);
    const between = (dial.r * 0.5 - (links[0]?.offsetHeight || 0)) / 0.5; // the links above and below it
    root.style.setProperty("--name", `${Math.max(20, Math.min(W * 0.074, H * 0.15, side / NAME_WIDTH, between))}px`);
  }
  root.style.setProperty("--drawing", `${Math.ceil(reach) * 2}px`);
  for (const name of ["x", "y", "r"] as const) root.style.setProperty(`--dial-${name}`, `${dial[name]}px`);
  for (const el of links) {
    const spot = spots?.get(el.dataset.id!);
    const { w, h } = sizes.get(el.dataset.id!)!;
    el.style.transform = spot ? `translate(${Math.round(spot.side < 0 ? spot.x - w : spot.x)}px, ${Math.round(spot.y - h)}px)` : "";
  }
  return { dial, spots: spots ?? new Map<string, Spot>() };
};
