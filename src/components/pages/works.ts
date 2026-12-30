// How the projects are shown: their names split into the name itself and what it is, and which pictures go where.
// Their texts and links stay in data/projects.ts. A project that is not listed here still works: it shows its image.
import { projectsData, type ProjectGroup } from "@/data/projects";

interface Look {
  /** The name, and what it is, where the title is not written as "Name — what it is". */
  name?: [string, string];
  /** What it is in a few words, for the list of all projects. */
  brief?: string;
  /** Its pictures in public/projects; the first one is the main one, whose most telling part is also in
   * small/ (960 pixels wide, for the list of all projects) and in thumb/ (288, for the same list on phones). */
  shots: string[];
  /** Close-ups for single features: the picture, and how that feature begins in the project's list. */
  parts?: [string, string][];
  /** The same site on a phone. */
  mobile?: string;
  /** Of a picture that is too wide, its left side says more than its middle. */
  left?: boolean;
  /** Has nothing at its edges that could be cut off. */
  bleed?: boolean;
  /** As white as the page, so it needs orange all around. */
  light?: boolean;
}
/** The projects of the ride, in this order. All others are only in the list below it. */
const RIDE = [
  "hivi-hospital-management",
  "wan-hotel",
  "kurdray-xray-detection",
  "ais-cafeteria",
  "wan-lounge",
  "shaheen-market",
  "k-engineer-career-platform",
  "pling-energy",
  "gulsher-group-platform",
];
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
    shots: ["hivi-home", "hivi-diseases", "hivi-inventory", "hivi-logs"],
    parts: [
      ["hivi-part-disease", "Specialized rare disease"],
      ["hivi-part-inventory", "Inventory management"],
      ["hivi-part-logs", "Complete audit logs"],
    ],
  },
  "kurdray-xray-detection": {
    brief: "Chest X-ray AI",
    shots: ["kurdray-results", "kurdray-home", "kurdray-details"],
    parts: [
      ["kurdray-details", "Per-model probability"],
      ["kurdray-analyze", "Support for multiple image"],
    ],
  },
  "k-engineer-career-platform": {
    brief: "Career platform",
    shots: ["k-engineer-home", "k-engineer-tools"],
    parts: [["k-engineer-tools", "ATS-optimized resume"]],
    mobile: "phone-k-engineer",
    left: true,
  },
  "gulsher-group-platform": {
    brief: "Website & operations",
    shots: ["gulsher-home", "gulsher-about"],
    parts: [["gulsher-industries", "Public corporate website"]],
    mobile: "phone-gulsher",
    left: true,
  },
  "fastaqar-portal-v2": {
    name: ["Fast Aqar", "Real estate portal"],
    shots: ["fastaqar-browse", "fastaqar-property"],
    parts: [["fastaqar-property", "Dynamic app variables"]],
    left: true,
    light: true,
  },
  "face-recognition-attendance-system": {
    brief: "Attendance system",
    name: ["Face Recognition", "Attendance System"],
    shots: ["face-recognition"],
    bleed: true,
  },
  "invonest-invoice-generator": {
    brief: "Invoice generator",
    shots: ["invonest", "invonest-languages"],
    parts: [
      ["invonest-maker", "Custom branding"],
      ["invonest-languages", "Full RTL/LTR"],
    ],
    mobile: "phone-invonest",
  },
  "wan-hotel": {
    shots: ["wan-hotel", "wan-hotel-1", "wan-hotel-2", "wan-hotel-3"],
    parts: [
      ["wan-hotel-1", "In-house list"],
      ["wan-hotel-2", "Check-in with guest"],
      ["wan-hotel-3", "Extensions and early"],
    ],
    mobile: "phone-wan-hotel",
    left: true,
  },
  "wan-hotel-mini-bar": {
    shots: ["wan-minibar", "wan-minibar-1", "wan-minibar-2"],
    parts: [
      ["wan-minibar-1", "Products with price"],
      ["wan-minibar-2", "Reports over seven"],
    ],
    mobile: "phone-wan-minibar",
    light: true,
  },
  "wan-hotel-inventory": {
    shots: ["wan-inventory", "wan-inventory-1", "wan-inventory-2"],
    parts: [["wan-inventory-2", "Take several items"]],
    mobile: "phone-wan-inventory",
    left: true,
  },
  "wan-hotel-guide": {
    shots: ["wan-guide", "wan-guide-1"],
    parts: [["wan-guide-1", "Hotel services"]],
    mobile: "phone-wan-guide",
  },
  "wan-lounge": {
    shots: ["wan-lounge", "wan-lounge-1", "wan-lounge-2"],
    parts: [
      ["wan-lounge-2", "Food, sweets"],
      ["wan-lounge-3", "Admin side"],
    ],
    mobile: "phone-wan-lounge",
  },
  "ais-cafeteria": {
    shots: ["ais", "ais-1"],
    parts: [["ais-1", "Card scanner"]],
    mobile: "phone-ais",
    left: true,
  },
  "business-lounge-cafe": { shots: ["lounge"], mobile: "phone-lounge" },
  "vonex-housekeeping": {
    shots: ["housekeeping", "housekeeping-1", "housekeeping-2"],
    parts: [
      ["housekeeping-1", "Task board"],
      ["housekeeping-2", "Staff list"],
    ],
    mobile: "phone-housekeeping",
    left: true,
    light: true,
  },
  "shaheen-oil": {
    shots: ["shaheen-oil", "shaheen-oil-1", "shaheen-oil-2"],
    parts: [
      ["shaheen-oil-1", "Fuel check"],
      ["shaheen-oil-2", "Debts of attendants"],
    ],
    mobile: "phone-shaheen-oil",
    left: true,
  },
  "shaheen-market": {
    shots: ["shaheen-market", "shaheen-market-1", "shaheen-market-2"],
    parts: [
      ["shaheen-market-1", "Reports for sales"],
      ["shaheen-market-2", "Products with cost"],
    ],
    light: true,
  },
  "deutschland-boutique": { shots: ["boutique", "boutique-1"], mobile: "phone-boutique", left: true, light: true },
  "amb-barber-shop": {
    shots: ["amb", "amb-1", "amb-2"],
    parts: [
      ["amb-1", "Four steps"],
      ["amb-4", "Barber dashboard"],
    ],
    mobile: "phone-amb",
  },
  "amb-barber-till": {
    shots: ["amb-till", "amb-till-1", "amb-till-2"],
    parts: [
      ["amb-till-1", "Appointments from"],
      ["amb-till-2", "Earnings, costs"],
    ],
    light: true,
  },
  "barber-schedule": { shots: ["schedule"], mobile: "phone-schedule", light: true },
  "jehan-copy": {
    shots: ["jehan", "jehan-1", "jehan-2"],
    parts: [
      ["jehan-1", "Study booklets"],
      ["jehan-2", "Price list"],
    ],
    mobile: "phone-jehan",
    light: true,
  },
  "pling-energy": {
    shots: ["pling", "pling-2", "pling-4"],
    parts: [
      ["pling-2", "Every flavour"],
      ["pling-3", "Eight flavours"],
    ],
    mobile: "phone-pling",
  },
  "high-wood": {
    shots: ["highwood", "highwood-1"],
    parts: [["highwood-1", "Collections for"]],
    mobile: "phone-highwood",
    left: true,
  },
  "gulsher-hr": {
    shots: ["gulsher-hr", "gulsher-hr-1", "gulsher-hr-2"],
    parts: [
      ["gulsher-hr-1", "Employee register"],
      ["gulsher-hr-2", "Recruitment"],
      ["gulsher-hr-3", "Attendance from"],
    ],
    mobile: "phone-gulsher-hr",
    left: true,
  },
  "gulsher-legal": {
    shots: ["gulsher-legal", "gulsher-legal-1", "gulsher-legal-2"],
    parts: [
      ["gulsher-legal-1", "Templates the lawyer"],
      ["gulsher-legal-2", "Companies and people"],
    ],
    mobile: "phone-gulsher-legal",
    left: true,
  },
  "gulsher-supply-chain": {
    shots: ["gulsher-supply", "gulsher-supply-1", "gulsher-supply-2"],
    parts: [
      ["gulsher-supply-1", "Branches, each"],
      ["gulsher-supply-2", "Suppliers kept once"],
    ],
    mobile: "phone-gulsher-supply",
    left: true,
  },
  "nawafith-alemaar": {
    shots: ["meter", "meter-1"],
    parts: [["meter-1", "Map of all meters"]],
    mobile: "phone-meter",
    left: true,
    light: true,
  },
  vonex: { shots: ["vonex"], mobile: "phone-vonex", left: true },
  "vonex-agency-crm": {
    shots: ["vonex-crm", "vonex-crm-1", "vonex-crm-2"],
    parts: [
      ["vonex-crm-1", "Invoices with"],
      ["vonex-crm-2", "Analytics from"],
    ],
    mobile: "phone-vonex-crm",
    left: true,
  },
  "vonex-sales": {
    shots: ["vonex-sales", "vonex-sales-1", "vonex-sales-2"],
    parts: [
      ["vonex-sales-1", "Calendar with"],
      ["vonex-sales-2", "Products, each"],
    ],
    mobile: "phone-vonex-sales",
    left: true,
  },
  "vonex-flow": { shots: ["vonex-flow"], mobile: "phone-vonex-flow", left: true },
  "smart-dental-center": {
    shots: ["dental", "dental-1"],
    parts: [["dental-1", "Treatments, each"]],
    mobile: "phone-dental",
    left: true,
  },
  auk: {
    shots: ["auk", "auk-1", "auk-2"],
    parts: [
      ["auk-1", "Campus pages"],
      ["auk-2", "Colleges, each"],
    ],
    mobile: "phone-auk",
    left: true,
  },
  "ai-course": {
    shots: ["ai-course", "ai-course-1"],
    parts: [
      ["ai-course", "Clusters found"],
      ["ai-course-1", "Curves of different"],
    ],
    light: true,
  },
  azeen: {
    shots: ["azeen", "azeen-1"],
    parts: [["azeen-1", "Areas drawn"]],
    mobile: "phone-azeen",
    left: true,
    light: true,
  },
  dealerflow: {
    shots: ["dealerflow", "dealerflow-1", "dealerflow-2"],
    parts: [
      ["dealerflow-1", "Cars with plate"],
      ["dealerflow-2", "Contracts for cash"],
    ],
    mobile: "phone-dealerflow",
    left: true,
    light: true,
  },
  atlas: {
    shots: ["atlas", "atlas-1"],
    parts: [["atlas-1", "Quests for every"]],
    mobile: "phone-atlas",
    left: true,
  },
};
const file = (name: string) => `/projects/${name}.webp`;

/** Its place among all: first the ride, then group by group. */
const place = ({ slug, group }: { slug: string; group: ProjectGroup }) =>
  RIDE.includes(slug) ? RIDE.indexOf(slug) : RIDE.length + GROUPS.findIndex(([id]) => id === group);

export const works = [...projectsData].sort((a, b) => place(a) - place(b)).map((project) => {
  const look = LOOKS[project.slug];
  const [name, what = ""] = look?.name ?? project.title.split(/ [—–] /);
  return {
    ...project,
    name,
    what,
    brief: look?.brief ?? what,
    small: look ? file(`small/${look.shots[0]}`) : project.image,
    thumb: look ? file(`thumb/${look.shots[0]}`) : project.image,
    shots: look ? look.shots.map(file) : [project.image],
    parts: (look?.parts ?? []).flatMap(([shot, begins]) => {
      const feature = project.features.find((text) => text.startsWith(begins));
      return feature ? [{ shot: file(shot), feature }] : [];
    }),
    mobile: look?.mobile && file(look.mobile),
    left: look?.left,
    bleed: look?.bleed,
    light: look?.light,
  };
});
export type Work = (typeof works)[number];

export const featured = works.filter(({ slug }) => RIDE.includes(slug));
/** In each group as in data/projects.ts, so that what belongs together stands together. */
export const groups = GROUPS.map(([id, name]) => ({
  id,
  name,
  works: projectsData.filter(({ group }) => group === id).map(({ slug }) => works.find((work) => work.slug === slug)!),
}));
