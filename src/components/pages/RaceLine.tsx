import { useEffect, useRef } from "react";
import { Cursor } from "./Cursor";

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
      <Cursor name={name} />
    </div>
  );
};
