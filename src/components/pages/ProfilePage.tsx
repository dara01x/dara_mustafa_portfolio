// Who Dara is, for people who come from a search: facts, what he builds, some of the work, and the usual questions.
import { useEffect, type CSSProperties, type MouseEvent } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { whole } from "./content";
import { profiles, type Profile } from "./profiles";
import { ProjectLink } from "./ProjectLink";
import { warmUp } from "./wipe";
import { works } from "./works";
import "./pages.css";

interface Props {
  profile: Profile;
  /** Shows another page. */
  onGo: (path: string) => void;
  /** Shows a part of the home page. */
  onClose: (to: string) => void;
}
export const ProfilePage = ({ profile, onGo, onClose }: Props) => {
  useEffect(warmUp, []);
  const go = (path: string) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    onGo(path);
  };
  const { name, what } = profile;
  const [small, strong, light] = profile.next;
  return (
    <main className="pp pp-project pp-profile" lang={profile.lang === "ku" ? "ckb" : profile.lang} dir={profile.lang === "en" ? "ltr" : "rtl"}>
      <header>
        <button type="button" onClick={() => onClose("hero")}>
          <ArrowLeft aria-hidden="true" /> {profile.home}
        </button>
        <button type="button" onClick={() => onClose("contact")}>
          {profile.talk} <ArrowUpRight aria-hidden="true" />
        </button>
      </header>
      <div className="pp-opening" style={{ "--n": name.length + what.length + 2 } as CSSProperties}>
        <h1>
          <b>{name}</b>{" "}
          <span>
            {what}
            <i>.</i>
          </span>
        </h1>
        <p>{whole(profile.lead)}</p>
        <nav className="pp-languages" aria-label="Language">
          {profiles.map(({ lang, path, label }) => (
            <a key={lang} href={path} hrefLang={lang} lang={lang === "ku" ? "ckb" : lang} aria-current={path === profile.path ? "page" : undefined} onClick={go(path)}>
              {label}
            </a>
          ))}
        </nav>
      </div>
      <dl className="pp-facts">
        {profile.facts.map(([title, fact]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{whole(fact)}</dd>
          </div>
        ))}
      </dl>
      <div className="pp-story">
        {profile.parts.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{whole(text)}</p>
          </section>
        ))}
      </div>
      <section className="pp-chosen">
        <h2>{profile.work}</h2>
        <ul>
          {profile.works.map(([slug, brief]) => {
            const work = works.find((each) => each.slug === slug)!;
            return (
              <li key={slug}>
                <ProjectLink slug={slug} onOpen={(slug) => onGo(`/project/${slug}/`)}>
                  <img src={work.small} alt="" width={840} height={449} loading="lazy" decoding="async" />
                  <b dir="ltr">{whole(work.name)}</b>
                  <span>{whole(brief)}</span>
                </ProjectLink>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="pp-asked">
        <h2>{profile.asked}</h2>
        <div>
          {profile.questions.map(([question, answer]) => (
            <div key={question}>
              <h3>{question}</h3>
              <p>{whole(answer)}</p>
            </div>
          ))}
        </div>
      </section>
      <a
        href="/#projects"
        className="pp-next"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          onClose("projects");
        }}
      >
        <span>
          <small>{small}</small>
          <strong>
            <b>{strong}</b> {light}
          </strong>
        </span>
        <ArrowUpRight aria-hidden="true" />
      </a>
    </main>
  );
};
