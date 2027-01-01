// The facts on each page for machines (schema.org). Only used while the site is built, see entry-server.tsx.
// They only say what can also be read on the pages: invented or hidden claims do more harm than good.
import { about, contact, roles } from "@/components/pages/content";
import { profiles } from "@/components/pages/profiles";
import { tools } from "@/components/pages/skills";
import { works } from "@/components/pages/works";
import { SITE, projectPath } from "./paths";
import type { Head } from "./head";

/** When the content last really changed. Search engines trust it as long as it is true.
 * Google wants the time and the time zone too; the sitemap takes only the day. */
export const UPDATED = "2026-12-31T21:06:31+00:00";

const skills = tools.map(({ name }) => name);
const ID = { "@id": `${SITE}/#person` };
const person = {
  "@type": "Person",
  ...ID,
  name: "Dara Mustafa",
  alternateName: ["Dara Mustafa Saleem", "Dara Mistefa", "دارا مصطفى", "دارا مستەفا"],
  url: `${SITE}/`,
  image: `${SITE}/profile-image.jpeg`,
  jobTitle: [roles[0].title, "Software Developer"],
  description: `Dara Mustafa is a programmer and software developer in Duhok, Kurdistan Region of Iraq, and ${roles[0].title} at ${roles[0].company}. ${about.bio}`,
  email: `mailto:${contact.email}`,
  telephone: contact.phone.replace(/ /g, ""),
  address: { "@type": "PostalAddress", addressLocality: "Duhok", addressRegion: "Kurdistan Region", addressCountry: "IQ" },
  worksFor: { "@type": "Organization", name: roles[0].company, url: "https://gulshergroup.com/" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "University of Duhok" },
  hasOccupation: {
    "@type": "Occupation",
    name: "Software Developer",
    occupationLocation: [
      { "@type": "City", name: "Duhok" },
      { "@type": "Country", name: "Iraq" },
    ],
    skills: skills.join(", "),
  },
  knowsLanguage: ["ku", "en", "ar"],
  knowsAbout: ["Software development", "Web development", "Business software", "Artificial intelligence", ...skills],
  sameAs: [contact.github, contact.linkedin],
};
const site = {
  "@type": "WebSite",
  "@id": `${SITE}/#website`,
  url: `${SITE}/`,
  name: "Dara Mustafa",
  alternateName: ["Dara Mustafa Saleem", "daramustafa.dev"],
  inLanguage: "en",
  publisher: ID,
};
const profilePage = ({ path, title, lang }: Head) => ({
  "@type": "ProfilePage",
  "@id": `${SITE}${path}#page`,
  url: SITE + path,
  name: title,
  inLanguage: lang,
  dateModified: UPDATED,
  isPartOf: { "@id": site["@id"] },
  mainEntity: ID,
});
const trail = (...steps: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: steps.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })),
});

const graph = (page: Head): object[] => {
  const { path } = page;
  const work = works.find(({ slug }) => projectPath(slug) === path);
  if (work)
    return [
      {
        "@type": "CreativeWork",
        "@id": `${SITE}${path}#project`,
        name: work.title,
        url: SITE + path,
        description: work.description,
        image: [SITE + work.shot, SITE + page.image],
        creator: { "@type": "Person", ...ID, name: person.name, url: person.url },
        keywords: work.technologies.join(", "),
        inLanguage: "en",
        ...((work.demo || work.github) && { sameAs: [work.demo, work.github].filter(Boolean) }),
      },
      trail(["Dara Mustafa", "/"], [work.name, path]),
    ];
  const profile = profiles.find((each) => each.path === path);
  if (profile)
    return [
      person,
      profilePage(page),
      {
        "@type": "FAQPage",
        "@id": `${SITE}${path}#questions`,
        inLanguage: page.lang,
        mainEntity: profile.questions.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text: text.replace(/\u00a0/g, " ") } })),
      },
      trail(["Dara Mustafa", "/"], [profile.title, path]),
    ];
  return [
    person,
    site,
    profilePage(page),
    {
      "@type": "ItemList",
      name: "Projects by Dara Mustafa",
      itemListElement: works.map(({ title, slug }, i) => ({ "@type": "ListItem", position: i + 1, name: title, url: SITE + projectPath(slug) })),
    },
  ];
};
export const factsOf = (page: Head) => ({ "@context": "https://schema.org", "@graph": graph(page) });
