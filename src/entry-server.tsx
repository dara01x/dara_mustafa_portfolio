// Writes the pages out as complete HTML when the site is built (scripts/pages.mjs), for search engines and chatbots that
// do not run scripts, and so that visitors see a page at once.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { about, contact, roles } from "./components/pages/content";
import { cases } from "./components/pages/cases";
import { profiles } from "./components/pages/profiles";
import { groups as skills } from "./components/pages/skills";
import { groups, works } from "./components/pages/works";
import { UPDATED, factsOf } from "./seo/facts";
import { LOST, pages, type Head } from "./seo/head";
import { SITE, projectPath } from "./seo/paths";

const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const tags = ({ title, description, image }: Omit<Head, "path">, path?: string) => [
  `<title>${safe(title)}</title>`,
  `<meta name="description" content="${safe(description)}" />`,
  `<meta name="robots" content="${path ? "index, follow, max-image-preview:large, max-snippet:-1" : "noindex"}" />`,
  `<meta property="og:type" content="${path?.startsWith("/project/") ? "article" : "profile"}" />`,
  `<meta property="og:site_name" content="Dara Mustafa" />`,
  `<meta property="og:title" content="${safe(title)}" />`,
  `<meta property="og:description" content="${safe(description)}" />`,
  `<meta property="og:image" content="${SITE}${image}" />`,
  `<meta property="og:image:width" content="1200" />`,
  `<meta property="og:image:height" content="630" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  ...(path ? [`<meta property="og:url" content="${SITE}${path}" />`, `<link rel="canonical" href="${SITE}${path}" />`] : []),
];
const languages = [
  ...profiles.map(({ lang, path }) => `<link rel="alternate" hreflang="${lang}" href="${SITE}${path}" />`),
  `<link rel="alternate" hreflang="x-default" href="${SITE}${profiles[0].path}" />`,
];

/** Every page: where it is, its language, what goes into its head and what into its body. */
export const written = pages.map((page) => ({
  path: page.path,
  lang: page.lang,
  head: [
    ...tags(page, page.path),
    ...(profiles.some(({ path }) => path === page.path) ? languages : []),
    `<script type="application/ld+json">${JSON.stringify(factsOf(page)).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    "),
  body: renderToString(
    <StaticRouter location={page.path}>
      <App />
    </StaticRouter>,
  ),
}));
/** Shown by GitHub Pages for every address without a page. Its body is drawn in the browser. */
export const lost = { lang: "en", head: tags(LOST).join("\n    "), body: "" };

export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages
  .map(({ path }) => {
    const work = works.find(({ slug }) => projectPath(slug) === path);
    const translated = profiles.some((each) => each.path === path);
    return [
      "  <url>",
      `    <loc>${SITE}${path}</loc>`,
      `    <lastmod>${UPDATED.slice(0, 10)}</lastmod>`,
      ...(translated ? profiles.map((each) => `    <xhtml:link rel="alternate" hreflang="${each.lang}" href="${SITE}${each.path}" />`) : []),
      ...(work ? [`    <image:image><image:loc>${SITE}${work.shot}</image:loc></image:image>`] : []),
      "  </url>",
    ].join("\n");
  })
  .join("\n")}
</urlset>
`;

/** The site in plain text, for chatbots that look for llms.txt. */
export const llms = `# Dara Mustafa

> ${pages[0].description}

- Full name: Dara Mustafa Saleem (also written Dara Mistefa, دارا مصطفى, دارا مستەفا)
- Work: ${roles[0].title} at ${roles[0].company}, programmer, software developer and AI engineer
- Based in: Duhok, Kurdistan Region of Iraq
- Works with: clients in Duhok, Erbil, Sulaymaniyah and all of Iraq, and remotely worldwide
- Open to: freelance projects, consulting and full-time roles
- Languages: ${about.facts[2].more}
- Education: B.Sc. in Electrical and Computer Engineering, University of Duhok, 2020–2025
- Email: ${contact.email}
- Phone and WhatsApp: ${contact.phone}
- GitHub: ${contact.github}
- LinkedIn: ${contact.linkedin}

## Pages

${pages.slice(0, 1 + profiles.length).map(({ path, title }) => `- [${title}](${SITE}${path})`).join("\n")}

## Questions and answers

${profiles[0].questions.map(([question, answer]) => `### ${question}\n${answer.replace(/\u00a0/g, " ")}`).join("\n\n")}

## Experience

${roles.map((role) => `### ${role.title}, ${role.company} (${role.period})\n${role.type}, ${role.place}\n${role.did.map((text) => `- ${text}`).join("\n")}`).join("\n\n")}

## Projects
${groups
  .map(
    (group) =>
      `\n### ${group.name}\n\n${group.works
        .map((work) => {
          const told = cases[work.slug];
          return `- [${work.title}](${SITE}${projectPath(work.slug)}): ${work.description}${told ? ` ${told.solution} ${told.result}` : ""} Built with ${work.technologies.join(", ")}.`;
        })
        .join("\n")}\n`,
  )
  .join("")}
## Skills

${skills.map((group) => `- ${group.name}: ${group.tools.map(({ name }) => name).join(", ")}`).join("\n")}
`;
