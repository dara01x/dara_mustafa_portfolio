// The title, the description and the picture of every page, for the browser, search engines and shared links.
import { profiles } from "@/components/pages/profiles";
import { works } from "@/components/pages/works";
import { projectPath } from "./paths";

export interface Head {
  path: string;
  title: string;
  description: string;
  /** For links that are shared. 1200 × 630. */
  image: string;
  lang: string;
}
const HOME_IMAGE = "/og%20image.png";

/** All pages that have their own address. */
export const pages: Head[] = [
  {
    path: "/",
    title: "Dara Mustafa | Programmer & Software Developer in Duhok, Kurdistan, Iraq",
    description:
      "Dara Mustafa is a programmer and software developer in Duhok, Kurdistan Region of Iraq, and CTO at Gulsher Group. 6+ years of web applications, business systems and AI, with 29 projects to look at.",
    image: HOME_IMAGE,
    lang: "en",
  },
  ...profiles.map(({ path, title, description, lang }) => ({ path, title, description, image: HOME_IMAGE, lang: lang === "ku" ? "ckb" : lang })),
  ...works.map((work) => ({
    path: projectPath(work.slug),
    title: `${work.name}${work.what && `: ${work.what}`} | Dara Mustafa`,
    description: `${work.description} Built by Dara Mustafa, software developer in Duhok, Kurdistan, Iraq.`,
    image: `/og/${work.slug}.jpg`,
    lang: "en",
  })),
];

export const LOST: Omit<Head, "path"> = { title: "Page not found | Dara Mustafa", description: "This address doesn’t lead anywhere.", image: HOME_IMAGE, lang: "en" };
