import { useEffect, useRef, useState, type CSSProperties } from "react";
import shapes from "@/assets/clients.svg";
import { clients } from "./content";

/**
 * The clients. Their logos are shapes of one file that take the colour of the text, so they turn orange when pointed at.
 * The logos and the paint load shortly before they are seen.
 */
export const Wall = () => {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    let leave: (() => void) | null = null;
    let gone = false;
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        watch.disconnect();
        setNear(true);
        import("./sweep")
          .then(({ paintWall }) => {
            if (!gone) leave = paintWall(box.current!);
          })
          .catch((error) => {
            console.warn("The drawing did not load.", error);
            box.current?.classList.add("is-done");
          });
      },
      { rootMargin: "150% 0px" },
    );
    watch.observe(box.current!);
    return () => {
      gone = true;
      watch.disconnect();
      leave?.();
    };
  }, []);
  return (
    <div className="pp-wall" ref={box}>
      <canvas aria-hidden="true" />
      <ul>
        {clients.map(({ name, field, logo, picture, size: [w, h], wide }) => (
          // no classes from here: the drawing sets them
          <li key={name}>
            <div style={{ "--wide": wide } as CSSProperties}>
              {picture ? (
                <img src={picture} width={w} height={h} alt="" loading="lazy" decoding="async" />
              ) : (
                <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
                  {near && <use href={`${shapes}#${logo}`} />}
                </svg>
              )}
            </div>
            <b>{name}</b>
            {field}
          </li>
        ))}
      </ul>
    </div>
  );
};
