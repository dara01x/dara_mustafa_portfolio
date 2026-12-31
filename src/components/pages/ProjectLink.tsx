import type { AnchorHTMLAttributes } from "react";
import { projectPath } from "@/seo/paths";

export interface Open {
  /** Shows the page of a project. */
  onOpen: (slug: string) => void;
}
/** Has a real address, so it also opens in a new tab. */
export const ProjectLink = ({ slug, onOpen, ...rest }: Open & { slug: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    {...rest}
    href={projectPath(slug)}
    onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      onOpen(slug);
    }}
  />
);
