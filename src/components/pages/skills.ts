// The skills, in their groups, with the projects and jobs of this site that name them.
import { Boxes, Brain, Eye, Webhook, Workflow, type LucideIcon } from "lucide-react";
import type { IconType } from "react-icons";
import {
  SiAdobeillustrator, SiAdobephotoshop, SiCanva, SiCplusplus, SiCss3, SiDocker, SiExpress, SiFigma, SiFirebase, SiGit,
  SiGithubactions, SiHtml5, SiJavascript, SiMongodb, SiNestjs, SiNextdotjs, SiNodedotjs, SiOpencv, SiPhp, SiPostgresql,
  SiPostman, SiPython, SiPytorch, SiReact, SiScikitlearn, SiSupabase, SiTailwindcss, SiTypescript, SiVite,
} from "react-icons/si";
import { roles, whole } from "./content";
import { works } from "./works";

type Icon = IconType | LucideIcon;
export type GroupId = "languages" | "frontend" | "backend" | "ai" | "devops" | "design";
export interface Tool {
  name: string;
  Icon: Icon;
  /** "Used in ...", or nothing where neither a project nor a job names it. */
  used: string;
  /** The place of its group in the list. */
  group: number;
}

/** "React 18" is React, and "HTML/CSS" is both. */
const names = (list: string[], tool: string) =>
  list.some((word) => word.replace(/ \d+$/, "") === tool || (word === "HTML/CSS" && (tool === "HTML5" || tool === "CSS3")));
const usedIn = (tool: string) => {
  const list = [
    ...new Set([
      ...works.filter((work) => names(work.technologies, tool)).map((work) => work.name),
      ...roles.filter((role) => names(role.with, tool)).map((role) => role.company),
    ]),
  ];
  if (!list.length) return "";
  return whole(`Used in ${list.slice(0, 3).join(", ")}${list.length > 3 ? ` and ${list.length - 3} more` : ""}`);
};

const all: { id: GroupId; name: string; tools: [string, Icon][] }[] = [
  {
    id: "languages",
    name: "Languages",
    tools: [["JavaScript", SiJavascript], ["TypeScript", SiTypescript], ["Python", SiPython], ["PHP", SiPhp], ["C++", SiCplusplus]],
  },
  {
    id: "frontend",
    name: "Frontend",
    tools: [["React", SiReact], ["Next.js", SiNextdotjs], ["HTML5", SiHtml5], ["CSS3", SiCss3], ["Tailwind CSS", SiTailwindcss]],
  },
  {
    id: "backend",
    name: "Backend",
    tools: [
      ["Node.js", SiNodedotjs], ["NestJS", SiNestjs], ["Express.js", SiExpress], ["REST APIs", Webhook],
      ["PostgreSQL", SiPostgresql], ["MongoDB", SiMongodb], ["Firebase", SiFirebase], ["Supabase", SiSupabase],
    ],
  },
  {
    id: "ai",
    name: "AI/ML & computer vision",
    tools: [["PyTorch", SiPytorch], ["OpenCV", SiOpencv], ["Scikit-learn", SiScikitlearn], ["Deep Learning", Brain], ["Computer Vision", Eye]],
  },
  {
    id: "devops",
    name: "DevOps & cloud",
    tools: [
      ["Git", SiGit], ["GitHub Actions", SiGithubactions], ["Postman", SiPostman], ["Docker", SiDocker], ["CI/CD", Workflow],
      ["Microservices", Boxes], ["Vite", SiVite],
    ],
  },
  { id: "design", name: "Design", tools: [["Figma", SiFigma], ["Photoshop", SiAdobephotoshop], ["Illustrator", SiAdobeillustrator], ["Canva", SiCanva]] },
];
export const groups = all.map(({ id, name, tools }, group) => ({
  id,
  name,
  tools: tools.map(([name, Icon]): Tool => ({ name, Icon, used: usedIn(name), group })),
}));
export const tools = groups.flatMap((group) => group.tools);
