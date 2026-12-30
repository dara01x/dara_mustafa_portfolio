// How the projects are shown: their names split into the name itself and what it is, and which pictures go where.
// Their texts and links stay in data/projects.ts. A project that is not listed here still works: it shows its image.
import { projectsData } from "@/data/projects";

interface Look {
  /** The name, and what it is, where the title is not written as "Name — what it is". */
  name?: [string, string];
  /** Its pictures in public/projects; the first one is the main one. */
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
const LOOKS: Record<string, Look> = {
  "hivi-hospital-management": {
    name: ["Hivi Hospital", "Management System"],
    shots: ["hivi-home", "hivi-diseases", "hivi-inventory", "hivi-logs"],
    parts: [
      ["hivi-part-disease", "Specialized rare disease"],
      ["hivi-part-inventory", "Inventory management"],
      ["hivi-part-logs", "Complete audit logs"],
    ],
  },
  "kurdray-xray-detection": {
    shots: ["kurdray-results", "kurdray-home", "kurdray-details"],
    parts: [
      ["kurdray-details", "Per-model probability"],
      ["kurdray-analyze", "Support for multiple image"],
    ],
  },
  "k-engineer-career-platform": {
    shots: ["k-engineer-home", "k-engineer-tools"],
    parts: [["k-engineer-tools", "ATS-optimized resume"]],
    mobile: "phone-k-engineer",
    left: true,
  },
  "gulsher-group-platform": {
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
    name: ["Face Recognition", "Attendance System"],
    shots: ["face-recognition"],
    bleed: true,
  },
  "invonest-invoice-generator": {
    shots: ["invonest", "invonest-languages"],
    parts: [
      ["invonest-maker", "Custom branding"],
      ["invonest-languages", "Full RTL/LTR"],
    ],
    mobile: "phone-invonest",
  },
};
const file = (name: string) => `/projects/${name}.webp`;

export const works = projectsData.map((project) => {
  const look = LOOKS[project.slug];
  const [name, what = ""] = look?.name ?? project.title.split(/ [—–] /);
  return {
    ...project,
    name,
    what,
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
