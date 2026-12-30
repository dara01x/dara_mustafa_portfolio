import { useEffect, useRef, useState } from "react";
import { ProjectLink, type Open } from "./ProjectLink";
import { whole } from "./content";
import { useMedia } from "./media";
import type { Peek } from "./peek";
import { groups, type Work } from "./works";

const inOrder = groups.flatMap((group) => group.works);

/** The project that is pointed at, painted; its code loads after the page itself. */
const Preview = ({ of: work, onOpen }: Open & { of: Work }) => {
  const frame = useRef<HTMLDivElement>(null);
  const peek = useRef<Peek | null>(null);
  const src = useRef(work.small);
  useEffect(() => {
    let gone = false;
    import("./peek")
      .then(({ createPeek }) => {
        if (gone) return;
        peek.current = createPeek(frame.current!, inOrder.map(({ small }) => small));
        peek.current.show(src.current);
      })
      .catch((error) => {
        console.warn("The painted preview did not load.", error);
        frame.current?.classList.add("is-plain");
      });
    return () => {
      gone = true;
      peek.current?.stop();
      peek.current = null;
    };
  }, []);
  useEffect(() => {
    src.current = work.small;
    peek.current?.show(work.small);
  }, [work]);
  return (
    <ProjectLink slug={work.slug} onOpen={onOpen} className="pp-peek" tabIndex={-1} aria-hidden="true">
      <div className="pp-painted" ref={frame}>
        <img src={work.small} alt="" loading="lazy" decoding="async" />
        <canvas />
      </div>
      <p>{whole(work.description)}</p>
    </ProjectLink>
  );
};

/** Every project by its name. With a mouse, the one that is pointed at is shown beside them; without, each has a small
 * picture. */
export const AllProjects = ({ onOpen }: Open) => {
  const mouse = useMedia("(min-width: 1000px) and (min-height: 480px) and (hover: hover)");
  const [at, setAt] = useState(inOrder[0]);
  return (
    <div className={mouse ? "pp-all is-mouse" : "pp-all"}>
      <div className="pp-groups">
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={`all-${group.id}`}>
            <h3 id={`all-${group.id}`}>{group.name}</h3>
            <ul>
              {group.works.map((work) => (
                <li key={work.slug}>
                  <ProjectLink
                    slug={work.slug}
                    onOpen={onOpen}
                    className={mouse && at === work ? "is-on" : undefined}
                    onPointerEnter={() => setAt(work)}
                    onFocus={() => setAt(work)}
                  >
                    {!mouse && <img src={work.thumb} alt="" width={288} height={154} loading="lazy" decoding="async" />}
                    <span>
                      <b>{whole(work.name)}</b> <span>{whole(work.brief)}</span>
                    </span>
                  </ProjectLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {mouse && <Preview of={at} onOpen={onOpen} />}
    </div>
  );
};
