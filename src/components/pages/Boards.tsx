import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { ProjectLink, type Open } from "./ProjectLink";
import { boardShape } from "./board";
import { whole } from "./content";
import { warmUp } from "./wipe";
import { groups } from "./works";

/** Columns that this many projects fill without a gap; others stand in fours. On small windows the styles decide. */
const COLUMNS: Record<number, number> = { 1: 1, 2: 2, 3: 3, 5: 5, 6: 3, 9: 3 };

/** A painted board, whose shape follows the width of its title. */
const Board = ({ group, onOpen }: Open & { group: (typeof groups)[number] }) => {
  const box = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const [el, name] = [box.current!, title.current!];
    const paint = el.querySelector<HTMLElement>(".pp-paint")!;
    const fit = () => {
      paint.style.clipPath = `path("${boardShape(el.offsetWidth, el.offsetHeight, name.offsetLeft + name.offsetWidth, name.offsetHeight)}")`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    for (const each of [el, name]) watch.observe(each);
    return () => watch.disconnect();
  }, []);
  const count = group.works.length;
  return (
    <section className="pp-board" ref={box} aria-labelledby={`projects-${group.id}`}>
      <div className="pp-paint" aria-hidden="true" />
      <h3 id={`projects-${group.id}`} ref={title}>
        {group.name}
      </h3>
      <ul className={count === 7 ? "is-odd is-seven" : count % 2 ? "is-odd" : undefined} style={{ "--columns": COLUMNS[count] ?? 4 } as CSSProperties}>
        {group.works.map((work) => (
          <li key={work.slug}>
            <ProjectLink slug={work.slug} onOpen={onOpen}>
              <img src={work.small} alt="" width={840} height={449} loading="lazy" decoding="async" />
              <b>{whole(work.name)}</b>
              <span>{whole(work.brief)}</span>
            </ProjectLink>
          </li>
        ))}
      </ul>
    </section>
  );
};

/** All projects: one board for each kind of them. */
export const Boards = ({ onOpen }: Open) => {
  const box = useRef<HTMLDivElement>(null);
  // the brush for the way into a project is made once the boards come near
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        watch.disconnect();
        warmUp();
      },
      { rootMargin: "50% 0px" },
    );
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="pp-boards" ref={box}>
      {groups.map((group) => (
        <Board key={group.id} group={group} onOpen={onOpen} />
      ))}
    </div>
  );
};
