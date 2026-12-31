// How the projects are shown: their names split into the name itself and what it is, and their main pictures.
// Their texts and links stay in data/projects.ts, and what their own pages tell beyond that in cases.ts. A project that
// is not listed here still works: it shows its image.
import { projectsData, type ProjectGroup } from "@/data/projects";

interface Look {
  /** The name, and what it is, where the title is not written as "Name — what it is". */
  name?: [string, string];
  /** What it is in a few words, for the boards: one line on phones, so up to 22 letters. */
  brief?: string;
  /** Its main picture in public/projects. In small/, under the same name, is the one for the boards: the most telling
   * part, and brighter where it is nearly black. */
  shot: string;
  /** The same site on a phone. */
  mobile?: string;
  /** Its pictures are nearly black, so they are shown brighter. */
  dim?: boolean;
}
const GROUPS: [ProjectGroup, string][] = [
  ["hotels", "Hotels & food"],
  ["shops", "Shops & services"],
  ["property", "Property & cars"],
  ["companies", "Companies & teams"],
  ["health", "Health & education"],
  ["own", "Own products"],
];
const LOOKS: Record<string, Look> = {
  "hivi-hospital-management": {
    brief: "Hospital management",
    name: ["Hivi Hospital", "Management System"],
    shot: "hivi-home",
  },
  "kurdray-xray-detection": {
    brief: "Chest X-ray AI",
    shot: "kurdray-results",
  },
  "k-engineer-career-platform": {
    brief: "Career platform",
    shot: "k-engineer-home",
    mobile: "phone-k-engineer",
  },
  "gulsher-group-platform": {
    brief: "Website & operations",
    shot: "gulsher-home",
    mobile: "phone-gulsher",
  },
  "fastaqar-portal-v2": {
    name: ["Fast Aqar", "Real estate portal"],
    shot: "fastaqar-browse",
  },
  "face-recognition-attendance-system": {
    brief: "Attendance system",
    name: ["Face Recognition", "Attendance System"],
    shot: "face-recognition",
  },
  "invonest-invoice-generator": {
    brief: "Invoice generator",
    shot: "invonest",
    mobile: "phone-invonest",
  },
  "wan-hotel": {
    shot: "wan-hotel",
    mobile: "phone-wan-hotel",
    dim: true,
  },
  "wan-hotel-inventory": {
    shot: "wan-inventory",
    mobile: "phone-wan-inventory",
    dim: true,
  },
  "wan-hotel-guide": {
    shot: "wan-guide",
    mobile: "phone-wan-guide",
  },
  "wan-lounge": {
    shot: "wan-lounge",
    mobile: "phone-wan-lounge",
    dim: true,
  },
  "ais-cafeteria": {
    brief: "School cafeteria",
    shot: "ais",
    mobile: "phone-ais",
    dim: true,
  },
  "business-lounge-cafe": { shot: "lounge", mobile: "phone-lounge" },
  "vonex-housekeeping": {
    shot: "housekeeping",
    mobile: "phone-housekeeping",
  },
  "shaheen-oil": {
    shot: "shaheen-oil",
    mobile: "phone-shaheen-oil",
    dim: true,
  },
  "shaheen-carwash": {
    brief: "Car wash & shop till",
    name: ["Shaheen Carwash", "System"],
    shot: "shaheen-carwash",
  },
  "deutschland-boutique": { shot: "boutique", mobile: "phone-boutique" },
  "amb-barber-shop": {
    shot: "amb",
    mobile: "phone-amb",
    dim: true,
  },
  "gulsher-hr": {
    shot: "gulsher-hr",
    mobile: "phone-gulsher-hr",
    dim: true,
  },
  "gulsher-legal": {
    shot: "gulsher-legal",
    mobile: "phone-gulsher-legal",
  },
  "gulsher-supply-chain": {
    shot: "gulsher-supply",
    mobile: "phone-gulsher-supply",
    dim: true,
  },
  "nawafith-alemaar": {
    brief: "Smart meters",
    shot: "meter",
    mobile: "phone-meter",
  },
  vonex: { shot: "vonex", mobile: "phone-vonex" },
  "vonex-agency-crm": {
    shot: "vonex-crm",
    mobile: "phone-vonex-crm",
    dim: true,
  },
  "vonex-sales": {
    shot: "vonex-sales",
    mobile: "phone-vonex-sales",
  },
  "vonex-flow": { shot: "vonex-flow", mobile: "phone-vonex-flow" },
  "ai-course": {
    shot: "ai-course",
  },
  azeen: {
    shot: "azeen",
    mobile: "phone-azeen",
  },
  dealerflow: {
    shot: "dealerflow",
    mobile: "phone-dealerflow",
  },
};
export const file = (name: string) => `/projects/${name}.webp`;

/** Board after board, and on each as in data/projects.ts, so that what belongs together stands together. */
const inOrder = GROUPS.flatMap(([id]) => projectsData.filter(({ group }) => group === id));
export const works = inOrder.map((project) => {
  const look = LOOKS[project.slug];
  const [name, what = ""] = look?.name ?? project.title.split(/ [—–] /);
  return {
    ...project,
    name,
    what,
    brief: look?.brief ?? what,
    small: look ? file(`small/${look.shot}`) : project.image,
    shot: look ? file(look.shot) : project.image,
    mobile: look?.mobile && file(look.mobile),
    dim: look?.dim,
  };
});
export type Work = (typeof works)[number];

export const groups = GROUPS.map(([id, name]) => ({ id, name, works: works.filter(({ group }) => group === id) }));
