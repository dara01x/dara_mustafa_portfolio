import { useEffect } from "react";
import { LOST, pages } from "@/seo/head";
import { SITE } from "@/seo/paths";

/** Each page brings its own title and description with it. This keeps them right while going from page to page. */
export const SEO = ({ path }: { path?: string }) => {
  useEffect(() => {
    const page = pages.find((each) => each.path === path);
    const { title, description, image, lang } = page ?? LOST;
    document.title = title;
    document.documentElement.lang = lang;
    const set = (selector: string, name: string, value: string) => document.querySelector(selector)?.setAttribute(name, value);
    set('meta[name="description"]', "content", description);
    set('meta[property="og:title"]', "content", title);
    set('meta[property="og:description"]', "content", description);
    set('meta[property="og:image"]', "content", SITE + image);
    if (page) {
      set('meta[property="og:url"]', "content", SITE + page.path);
      set('link[rel="canonical"]', "href", SITE + page.path);
    }
  }, [path]);
  return null;
};
