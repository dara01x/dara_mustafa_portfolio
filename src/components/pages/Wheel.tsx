import { useEffect, useRef, useState, type CSSProperties } from "react";
import { whole } from "./content";
import { groups, tools } from "./skills";

const GAP = 0.9; // between two groups, compared with the space between two tools
/** Where the tools stand on the wheel, counted in tools. */
const places = tools.map((tool, i) => i + tool.group * GAP);
const TURN = 6.5; // degrees from one to the next

/**
 * The skills around a large wheel, of which phones show the right side. It turns while the page scrolls, and a needle
 * points at one after the other. The drawing code loads after the page itself, so it never holds up the text.
 */
export const Wheel = () => {
  const way = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    let leave: (() => void) | null = null;
    let gone = false;
    import("./turn")
      .then(({ turnWheel }) => {
        if (!gone) leave = turnWheel(way.current!, places, TURN, setAt);
      })
      .catch((error) => console.warn("The drawing did not load.", error));
    return () => {
      gone = true;
      leave?.();
    };
  }, []);
  const tool = tools[at];
  return (
    <div className="pp-way" ref={way} style={{ "--n": tools.length } as CSSProperties}>
      <div className="pp-wheel">
        <i aria-hidden="true" />
        <canvas aria-hidden="true" />
        <ul>
          {tools.map(({ name, Icon, used }, i) => (
            <li key={name} className={i === at ? "is-on" : ""} style={{ "--turn": `${places[i] * TURN}deg` } as CSSProperties}>
              <Icon aria-hidden="true" /> {whole(name)}
              {used && <span className="sr-only">. {used}</span>}
            </li>
          ))}
        </ul>
        <svg viewBox="0 0 70 12" aria-hidden="true">
          <path d="M0 2L68 5.4V6.6L0 10Z" />
        </svg>
        <p aria-hidden="true">
          <b>{groups[tool.group].name}</b>
          <span>{tool.used}</span>
        </p>
      </div>
    </div>
  );
};
