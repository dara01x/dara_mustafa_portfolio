import { useEffect, useRef } from "react";

/**
 * A road of paint behind the jobs of its section, with a cursor that paints it.
 * The drawing code loads after the page itself, so it never holds up the text.
 */
export const RaceLine = ({ name }: { name: string }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let leave: (() => void) | null = null;
    let gone = false;
    import("./road")
      .then(({ drive }) => {
        if (!gone) leave = drive(box.current!);
      })
      .catch((error) => console.warn("The drawing did not load.", error));
    return () => {
      gone = true;
      leave?.();
    };
  }, []);
  return (
    <div className="pp-road" ref={box} aria-hidden="true">
      <svg className="pp-ahead">
        <path />
        <g />
      </svg>
      <div className="pp-finish" />
      <svg className="pp-cursor" viewBox="0 0 92 80">
        <path className="is-shade" d="M0 0L6 53 19.5 40 37 38.5Z" />
        <circle r="9" />
        <path d="M0 0L6 53 19.5 40 37 38.5Z" />
        <g>
          <rect x="29" y="48" width="58" height="27" rx="8" />
          <text x="58" y="66.5">{name}</text>
        </g>
      </svg>
    </div>
  );
};
