// The robot that was put together in the workshop ("Ivory"), and the white studio it stands in.
type Vec3 = [number, number, number];

/** Everything on it wears one of these: a colour, how rough it is, and how much clear lacquer is on top. */
const linear = (hex: string) =>
  [1, 3, 5].map((i) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
const [BONE, ORANGE] = ["#ddd2c4", "#ff5a05"];
/** face, shell, jaw, ears, top, sides, neck, body, then accents, dark parts and glass */
const PAINTS: [string, number, number][] = [
  [BONE, 0.35, 1],
  [BONE, 0.5, 0.45],
  [BONE, 0.5, 0.45],
  [BONE, 0.5, 0.45],
  [BONE, 0.5, 0.45],
  [ORANGE, 0.5, 0.45],
  [BONE, 0.5, 0.45],
  [BONE, 0.5, 0.45],
  [ORANGE, 0.35, 0.5],
  ["#070708", 0.3, 1],
  ["#0c0c0e", 0.3, 1],
];
export const PAINT = PAINTS.flatMap(([hex]) => linear(hex));
export const COAT = PAINTS.flatMap(([, rough, film]) => [rough, film]);
export const SHINE = linear("#ffe2b8"); // of its lights
/** The eyes on the glass: from the middle, height, half width, half height, slope */
export const EYES = [0.27, 0.12, 0.0875, 0.0272, 0.5];
export const NUMBER = "01";

/** The shape of each part, compared with how it was built: how wide and tall the head is, its own size, how far it leans. */
export const measure = (name: string) => {
  const head = name !== "body" && !name.startsWith("screw");
  const wing = name.startsWith("side");
  return {
    wide: head ? 1.0712 : 1,
    tall: head ? 1.0618 : 1,
    size: name === "top" ? 1.0206 : wing ? 0.9588 : name === "body" ? 1.14 : 1,
    lean: wing ? -0.1176 : 0,
  };
};

/** What the paint mirrors where there is no lamp: below, above, behind. */
export const SKY = [0.16, 0.15, 0.14, 0.05, 0.049, 0.052, 0.46, 0.45, 0.44];
/** roll: how far a lamp is tilted. fall: 1 if it fades out completely to its lower edge. */
const LAMPS: { from: Vec3; size: [number, number]; soft: number; colour: Vec3; roll?: number; fall?: number }[] = [
  { from: [-0.35, 0.95, 0.62], size: [0.62, 0.34], soft: 0.08, roll: -0.35, colour: [3, 2.93, 2.8], fall: 0.5 },
  { from: [0.92, 0.1, 0.62], size: [0.05, 1.1], soft: 0.03, colour: [5.2, 5.1, 5], fall: 0.35 },
  { from: [1, 0.35, -0.45], size: [0.45, 1.4], soft: 0.2, colour: [0.75, 0.73, 0.7] },
  { from: [-0.9, 0.1, 0.55], size: [0.22, 0.9], soft: 0.16, colour: [1.3, 1.27, 1.21] },
];
export const LAMP_COUNT = LAMPS.length;
/** For each lamp: where and how soft, sideways and width, upwards and height, colour and fall-off. */
export const lamps = () => {
  const out = new Float32Array(LAMP_COUNT * 16);
  LAMPS.forEach(({ from, size, soft, colour, roll = 0, fall = 0 }, i) => {
    const l = Math.hypot(...from);
    const n = from.map((x) => x / l);
    const up = Math.abs(n[1]) > 0.95 ? [0, 0, -1] : [0, 1, 0];
    const t = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]];
    const k = Math.hypot(...t);
    const s = t.map((x) => x / k);
    const b = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]];
    const [cos, sin] = [Math.cos(roll), Math.sin(roll)];
    const across = s.map((x, k) => x * cos + b[k] * sin);
    const along = b.map((x, k) => x * cos - s[k] * sin);
    out.set([...n, soft, ...across, size[0], ...along, size[1], ...colour, fall], i * 16);
  });
  return out;
};

/** The marks painted on it: its number on the side, a small label below, and the number again on the shoulder. */
export const drawMarks = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 1024, 256);
  c.fillStyle = "#fff";
  c.textBaseline = "middle";
  const words = (string: string, size: number, x: number, y: number, font: string, align: CanvasTextAlign = "left") => {
    c.font = `${font} ${size}px 'Albert Sans', Arial, sans-serif`;
    c.textAlign = align;
    c.fillText(string, x, y);
  };
  const shape = (...p: number[]) => {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.fill();
  };
  const number = (x: number) => {
    words(NUMBER, 210, x + 122, 122, "italic 800", "center");
    shape(x + 20, 212, x + 150, 212, x + 142, 226, x + 12, 226);
    shape(x + 164, 212, x + 200, 212, x + 192, 226, x + 156, 226);
  };
  number(0);
  number(512);
  words(`DM-${NUMBER}`, 62, 256 + 18, 92, "italic 800");
  words("HUMAN FRIENDLY", 22, 256 + 19, 190, "700");
  let s = 5; // a bar code
  for (let i = 276; i < 492; ) {
    s = (s * 16807) % 2147483647;
    const k = 2 + (s % 3) * 2;
    c.fillRect(i, 134, k, 34);
    i += k + 2 + ((s >> 4) % 3) * 2;
  }
  return canvas;
};
