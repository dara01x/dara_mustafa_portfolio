import { useEffect, useRef, type MutableRefObject, type ReactNode } from "react";
import type { Player, Show } from "./stage";

interface PartViewProps {
  show: Show;
  className?: string;
  /** Gets the controls. */
  player?: MutableRefObject<Pick<Player, "talk"> | null>;
  children?: ReactNode;
}

/**
 * A part of the helmet in its dial.
 * The drawing code loads after the page itself, so it never holds up the text.
 */
export const PartView = ({ show, className = "", player, children }: PartViewProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let made: Player | null = null;
    let gone = false;
    if (player) player.current = { talk: () => made?.talk() };
    import("./stage")
      .then(({ play }) => {
        if (gone) return;
        made = play(box.current!, canvas.current!, show);
      })
      .catch((error) => console.warn("The drawing did not load.", error));
    return () => {
      gone = true;
      made?.dispose();
    };
  }, [show, player]);
  return (
    <div className={`pp-part ${className}`} ref={box}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
};
