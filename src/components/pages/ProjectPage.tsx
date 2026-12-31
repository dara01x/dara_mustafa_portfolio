// The page of one project: it stands on a laptop and a phone, then come its facts, its story and its further screens.
import { useEffect, type CSSProperties } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { cases } from "./cases";
import { whole } from "./content";
import { Laptop, Phone } from "./Device";
import { ProjectLink, type Open } from "./ProjectLink";
import { layers } from "./stack";
import { warmUp } from "./wipe";
import { file, works, type Work } from "./works";
import "./pages.css";

const PART: Record<string, string> = { "Full-Stack": "Full-stack development", Frontend: "Frontend development", "AI/ML": "AI development" };
const STATUS: Record<string, string> = { Production: "In production" };

export const ProjectPage = ({ work, onOpen, onClose }: Open & { work: Work; onClose: (to: string) => void }) => {
  const next = works[(works.indexOf(work) + 1) % works.length];
  const told = cases[work.slug];
  const { name, dim } = work;
  const facts = [...(told?.facts ?? []), ["My part", PART[work.type] ?? work.type], ["Status", STATUS[work.status] ?? work.status]];
  const story = told
    ? [["The need", told.need], ["The solution", told.solution], ["The result", told.result]]
    : [["About", work.longDescription ?? work.description]];
  const screens = told?.screens ?? [];
  // what is not told with a screen
  const features = work.features.filter((text) => !screens.some(([, , , begins]) => begins && text.startsWith(begins)));
  const window = { name, dim, address: work.demo ? new URL(work.demo).host : `${name}, ${work.brief}` };

  useEffect(warmUp, []);

  return (
    <main className="pp pp-project">
      <header>
        <button type="button" onClick={() => onClose("projects")}>
          <ArrowLeft aria-hidden="true" /> All projects
        </button>
        <button type="button" onClick={() => onClose("contact")}>
          Let’s talk <ArrowUpRight aria-hidden="true" />
        </button>
      </header>
      <div className="pp-opening" style={{ "--n": name.length + work.what.length + 2 } as CSSProperties}>
        <h1>
          <b>{whole(name)}</b>{" "}
          <span>
            {whole(work.what)}
            <i>.</i>
          </span>
        </h1>
        <p>{whole(work.description)}</p>
        {(work.demo || work.github) && (
          <p className="pp-buttons">
            {work.demo && (
              <a href={work.demo} target="_blank" rel="noopener noreferrer">
                Open the live site <ArrowUpRight aria-hidden="true" />
              </a>
            )}
            {work.github && (
              <a href={work.github} target="_blank" rel="noopener noreferrer" className="is-code">
                View code <ArrowUpRight aria-hidden="true" />
              </a>
            )}
          </p>
        )}
      </div>
      <div className={work.mobile ? "pp-devices" : "pp-devices is-alone"}>
        <Laptop src={work.shot} alt={`${name} on a laptop`} first {...window} />
        {work.mobile && <Phone src={work.mobile} alt={`${name} on a phone`} dim={dim} first />}
      </div>
      <dl className="pp-facts">
        {facts.map(([what, fact]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{whole(fact)}</dd>
          </div>
        ))}
      </dl>
      <div className="pp-story">
        {story.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{whole(text)}</p>
          </section>
        ))}
      </div>
      {!!screens.length && (
        <ol className="pp-screens">
          {screens.map(([shot, title, text]) => (
            <li key={shot}>
              <Laptop src={file(shot)} alt={`${name}, ${title}`} {...window} />
              <div>
                <h2>{whole(title)}</h2>
                <p>{whole(text)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="pp-more">
        <section>
          <h2>{screens.length ? "What else it does" : "What it does"}</h2>
          <ul>
            {features.map((text) => (
              <li key={text}>{whole(text)}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>How it is built</h2>
          <dl>
            {layers(work.technologies).map((layer) => (
              <div key={layer.name}>
                <dt>
                  {layer.name}
                  <small>{layer.text}</small>
                </dt>
                <dd>
                  {layer.with.map((text) => (
                    <span key={text}>{whole(text)}</span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <ProjectLink slug={next.slug} onOpen={onOpen} className="pp-next">
        <span>
          <small>Next project</small>
          <strong>
            <b>{whole(next.name)}</b> {whole(next.what)}
          </strong>
        </span>
        <ArrowUpRight aria-hidden="true" />
      </ProjectLink>
    </main>
  );
};
