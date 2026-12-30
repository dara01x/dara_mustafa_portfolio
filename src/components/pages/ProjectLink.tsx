import type { AnchorHTMLAttributes } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Work } from "./works";

export interface Open {
  /** Shows the page of a project. */
  onOpen: (slug: string) => void;
}
/** Has a real address, so it also opens in a new tab. */
export const ProjectLink = ({ slug, onOpen, ...rest }: Open & { slug: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    {...rest}
    href={`#/project/${slug}`}
    onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      onOpen(slug);
    }}
  />
);

/** Everywhere a project leads to. */
export const ProjectLinks = ({ of: work, onOpen }: Open & { of: Work }) => (
  <p className="pp-go">
    <ProjectLink slug={work.slug} onOpen={onOpen} aria-label={`View details of ${work.name}`}>
      View details <ArrowRight aria-hidden="true" />
    </ProjectLink>
    {work.demo && (
      <a href={work.demo} target="_blank" rel="noopener noreferrer">
        Live demo <ArrowUpRight aria-hidden="true" />
      </a>
    )}
    {work.github && (
      <a href={work.github} target="_blank" rel="noopener noreferrer">
        View code <ArrowUpRight aria-hidden="true" />
      </a>
    )}
  </p>
);
