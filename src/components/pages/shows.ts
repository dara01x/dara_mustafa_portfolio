// What the about page shows of the helmet.
import type { Face } from "./faces";

/** About: one close-up for each fact. Pointed at, the first turns to the visitor, the second shows its mind, the third
 * talks, and the gears of the fourth turn. */
export const faces: Face[] = [
  { middle: ["visor", [0.05, 0.02, 0.2]], size: 1.45, face: [0.05, -0.32], pointed: { face: [0.02, -0.1] } },
  { middle: ["core", [0, 0.12, 0]], size: 0.92, face: [0.1, -0.95], pointed: { face: [0.1, -0.8], open: 1, dark: true } },
  { middle: ["mask", [0, 0.05, 0.1]], size: 1.5, face: [-0.04, 0.55], pointed: { face: [-0.04, 0.3], talks: true } },
  { middle: ["earL", [0, 0.02, 0]], size: 1.4, face: [0.08, -1.22], gears: 0.03, pointed: { face: [0.08, -1.05], gears: 0.4, open: 0.5 } },
];
