import { Fragment, useEffect, useRef, useState } from "react";
import { groups, tools, type GroupId } from "./skills";

/**
 * The order of the groups, and how wide the keys with their names are, in quarters of a key: every row is equally long.
 * The last two are shorter, for the screen beside them, so each has to be told where it starts.
 */
const ORDER: [GroupId, number][] = [
  ["languages", 6],
  ["frontend", 6],
  ["ai", 8],
  ["design", 8],
  ["backend", 8],
  ["devops", 12],
];
/** Where a long name may go on in a second line: with a hyphen, or without one. */
const SPLIT: Record<string, string> = { Microservices: "Micro\u00ADservices", PostgreSQL: "Postgre\u200BSQL" };

/**
 * The skills as the keys of a keyboard. Its small screen tells more about the one that is pointed at.
 * The drawing code loads after the page itself, so it never holds up the text.
 */
export const Keyboard = () => {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(-1);
  useEffect(() => {
    let leave: (() => void) | null = null;
    let gone = false;
    import("./keys")
      .then(({ switchOn }) => {
        if (!gone) leave = switchOn(box.current!);
      })
      .catch((error) => console.warn("The drawing did not load.", error));
    return () => {
      gone = true;
      leave?.();
    };
  }, []);
  const tool = tools[at];
  return (
    <div className="pp-desk" ref={box}>
      <canvas aria-hidden="true" />
      <div className="pp-keys" onPointerLeave={(e) => e.pointerType === "mouse" && setAt(-1)}>
        <ul>
          {ORDER.map(([id, wide]) => {
            const group = groups.find((g) => g.id === id)!;
            return (
              <Fragment key={id}>
                <li className="is-name" style={{ gridColumn: `${id === "backend" || id === "devops" ? 1 : "auto"} / span ${wide}` }}>
                  <h3>{group.name}</h3>
                </li>
                {group.tools.map((tool) => {
                  const { name, Icon, used } = tool;
                  const i = tools.indexOf(tool);
                  const point = () => setAt(i);
                  return (
                    <li key={name} data-key className={i === at ? "is-on" : ""} onPointerEnter={point} onPointerDown={point}>
                      {/* no classes from here: the drawing sets them */}
                      <div>
                        <Icon aria-hidden="true" />
                        <span>{SPLIT[name] ?? name}</span>
                        {used && <span className="sr-only">. {used}</span>}
                      </div>
                    </li>
                  );
                })}
              </Fragment>
            );
          })}
        </ul>
        <div className="pp-screen" aria-hidden="true">
          {tool ? (
            <>
              <tool.Icon />
              <b>{tool.name}</b>
              <span>{tool.used || groups[tool.group].name}</span>
            </>
          ) : (
            <>
              <b>{tools.length} tools</b>
              <span className="is-mouse">Point at a key</span>
              <span className="is-touch">Tap a key</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
