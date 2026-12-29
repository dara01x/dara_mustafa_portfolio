// What each page shows of the helmet.
import type { Face } from "./faces";
import type { Show } from "./stage";

const watch = { ticks: 144, long: (i: number) => (i % 36 === 0 ? 1 : i % 12 === 0 ? 0.72 : 0) };

/** About: one close-up for each fact. Pointed at, the first turns to the visitor, the second shows its mind, the third
 * talks, and the gears of the fourth turn. */
export const faces: Face[] = [
  { middle: ["visor", [0.05, 0.02, 0.2]], size: 1.45, face: [0.05, -0.32], pointed: { face: [0.02, -0.1] } },
  { middle: ["core", [0, 0.12, 0]], size: 0.92, face: [0.1, -0.95], pointed: { face: [0.1, -0.8], open: 1, dark: true } },
  { middle: ["mask", [0, 0.05, 0.1]], size: 1.5, face: [-0.04, 0.55], pointed: { face: [-0.04, 0.3], talks: true } },
  { middle: ["earL", [0, 0.02, 0]], size: 1.4, face: [0.08, -1.22], gears: 0.03, pointed: { face: [0.08, -1.05], gears: 0.4, open: 0.5 } },
];
/** The dial of the experience page shows years: one long tick for each January, one short tick for every other month. */
export const time = { first: 2020, years: new Date().getFullYear() - 2019 };
/** The memory: the plates at the back of the head. */
export const memory: Show = {
  ticks: time.years * 12,
  long: (i) => (i % 12 === 0 ? 1 : 0),
  face: [0.14, -1.12],
  fit: 0.86,
  size: 0.86,
  swing: 0.25,
  pieces: {
    core: {},
    neck: {},
    earinL: {},
    top: { at: [0, 0.3, -0.06], away: [0, 0.5, 0] },
    rearL: { at: [0.14, 0.06, -0.2], away: [0.3, 0.1, -0.4] },
    rearR: { at: [-0.14, 0.06, -0.2], away: [-0.3, 0.1, -0.4] },
    crownL: { at: [0.06, 0.14, -0.04], away: [0.1, 0.4, 0] },
    crownR: { at: [-0.06, 0.14, -0.04], away: [-0.1, 0.4, 0] },
  },
};
/** The eyes: the visor looks at the visitor. */
export const eyes: Show = {
  ...watch,
  face: [0.06, -0.2],
  fit: 1.24,
  swing: 0.6,
  eyes: true,
  pieces: { visor: { away: [0, 0, 0.5] }, eyes: { away: [0, 0, -0.5] } },
};
/** The ears, with their wings. */
export const ears: Show = {
  ...watch,
  face: [0.1, -1.1],
  fit: 0.84,
  pieces: {
    earL: { at: [0.34, 0, 0], away: [0.5, 0, 0], roll: 0.5 },
    earinL: { away: [-0.3, 0, 0], roll: -0.5 },
    sideL: { at: [0.16, -0.02, -0.02], away: [0.2, 0.5, -0.2] },
  },
};
/** The gears. */
export const gears: Show = {
  ...watch,
  face: [0.24, -0.82],
  fit: 0.94,
  pieces: { earinL: { roll: 1, grow: 1.75 }, earL: { at: [0.92, 0, 0], roll: -1 } },
};
/** The voice: mouth and jaw, which move when the visitor types. */
export const voice: Show = {
  ...watch,
  face: [0.08, -0.5],
  fit: 0.94,
  shift: [0, -0.14],
  pieces: { jaw: { talk: 0.16, away: [0, -0.4, 0.2] }, mask: { talk: 0.04, away: [0, 0, 0.6] }, neck: {} },
};
