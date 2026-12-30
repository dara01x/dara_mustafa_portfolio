// The page of one project.
import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { ProjectLink, type Open } from "./ProjectLink";
import { whole } from "./content";
import { paintPictures } from "./painted";
import { warmUp } from "./wipe";
import { works, type Work } from "./works";
import "./pages.css";

/** A picture that is painted onto the page; the image is only shown where nothing can be painted. */
const Painted = ({ src, alt, left }: { src: string; alt: string; left?: boolean }) => (
  <div className="pp-painted" role="img" aria-label={alt}>
    <img src={src} alt="" loading="lazy" decoding="async" className={left ? "is-left" : ""} />
    <canvas />
  </div>
);

export const ProjectPage = ({ work, onOpen, onClose }: Open & { work: Work; onClose: (to: string) => void }) => {
  const page = useRef<HTMLElement>(null);
  const next = works[(works.indexOf(work) + 1) % works.length];
  const { parts } = work;
  // the first sentence stands large
  const [first, ...more] = (work.longDescription ?? work.description).split(/(?<=\.)\s+(?=[A-Z])/);
  const rest = work.features.filter((text) => !parts.some(({ feature }) => feature === text));

  useEffect(() => {
    const el = page.current!;
    const { left, bleed, light, shots } = work;
    const stop = paintPictures(
      [...el.querySelectorAll<HTMLElement>(".pp-painted")].map((el, i) => ({ el, bleed, light, left: !i && left, shots: i ? [parts[i - 1].shot] : shots })),
    );
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("is-seen")), { threshold: 0.3 });
    seen.observe(el.querySelector(".pp-first")!);
    warmUp();
    return () => {
      stop();
      seen.disconnect();
    };
  }, [work, parts]);

  return (
    <main className="pp pp-project" ref={page}>
      <header>
        <button type="button" onClick={() => onClose("projects")}>
          <ArrowLeft aria-hidden="true" /> All projects
        </button>
        <button type="button" onClick={() => onClose("contact")}>
          Let’s talk <ArrowUpRight aria-hidden="true" />
        </button>
      </header>
      <div className="pp-opening" style={{ "--n": work.name.length + work.what.length + 2 } as CSSProperties}>
        <h1>
          <b>{whole(work.name)}</b>{" "}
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
                Live demo <ArrowUpRight aria-hidden="true" />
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
      <div className="pp-first">
        <Painted src={work.shots[0]} alt={`${work.name}, screenshot`} left={work.left} />
        {work.mobile && (
          <div className="pp-phone">
            <img src={work.mobile} alt={`${work.name} on a phone`} decoding="async" />
          </div>
        )}
      </div>
      <div className="pp-story">
        <div>
          <p>{whole(first)}</p>
          {!!more.length && <p>{whole(more.join(" "))}</p>}
        </div>
        <dl>
          <dt>Type</dt>
          <dd>{work.type}</dd>
          <dt>Status</dt>
          <dd>{work.status}</dd>
          {!!work.technologies.length && (
            <>
              <dt>Built with</dt>
              <dd>{whole(work.technologies.join(", "))}</dd>
            </>
          )}
        </dl>
      </div>
      {!!parts.length && (
        <ol className="pp-close">
          {parts.map(({ shot, feature }) => (
            <li key={shot}>
              <Painted src={shot} alt={`${work.name}, screenshot of this feature`} />
              <h2>{whole(feature)}</h2>
            </li>
          ))}
        </ol>
      )}
      <div className="pp-features">
        <h2>{parts.length ? "And it also has" : "Key features"}</h2>
        <ul>
          {rest.map((text) => (
            <li key={text}>{whole(text)}</li>
          ))}
        </ul>
      </div>
      <ProjectLink slug={next.slug} onOpen={onOpen} className="pp-next">
        <span>
          <small>Next project</small>
          <b style={{ "--n": next.name.length } as CSSProperties}>
            {whole(next.name)} <ArrowRight aria-hidden="true" />
          </b>
          <span>{whole(next.what)}</span>
        </span>
        <img src={next.shots[0]} alt="" loading="lazy" decoding="async" className={next.left ? "is-left" : ""} />
      </ProjectLink>
    </main>
  );
};
