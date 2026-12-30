import { useEffect, useRef, type CSSProperties } from "react";
import { Cursor } from "./Cursor";
import { ProjectLink, ProjectLinks, type Open } from "./ProjectLink";
import { whole } from "./content";
import { featured } from "./works";

/**
 * The featured projects on a road of paint: they drive past while the page scrolls, and a cursor paints the road.
 * The code that moves them loads after the page itself; if it cannot, they stand below each other.
 */
export const Ride = ({ name, onOpen }: Open & { name: string }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let leave: (() => void) | null = null;
    let gone = false;
    import("./drive")
      .then(({ drive }) => {
        if (!gone) leave = drive(box.current!);
      })
      .catch((error) => {
        console.warn("The ride did not load.", error);
        box.current?.classList.add("is-plain");
      });
    return () => {
      gone = true;
      leave?.();
    };
  }, []);
  return (
    <div className="pp-ride" ref={box} style={{ "--n": featured.length } as CSSProperties}>
      <div className="pp-stage">
        <ol>
          {featured.map((work) => (
            <li key={work.slug}>
              <ProjectLink slug={work.slug} onOpen={onOpen} className="pp-board" tabIndex={-1} aria-hidden="true">
                <img src={work.shots[0]} alt="" loading="lazy" decoding="async" draggable={false} className={work.left ? "is-left" : ""} />
              </ProjectLink>
              <div className="pp-told">
                <div>
                  <h3>{whole(work.name)}</h3>
                  <p className="is-what">{whole(work.what)}</p>
                </div>
                <p>{whole(work.description)}</p>
                <ProjectLinks of={work} onOpen={onOpen} />
              </div>
            </li>
          ))}
        </ol>
        <div className="pp-lead" aria-hidden="true">
          <Cursor name={name} />
        </div>
      </div>
    </div>
  );
};
