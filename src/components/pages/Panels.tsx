import { useEffect, useRef, type ReactNode } from "react";
import type { Face } from "./faces";

/**
 * Slanted panels, each with a close-up of the robot behind its text. The one that is pointed at grows.
 * The drawing code loads after the page itself, so it never holds up the text.
 */
export const Panels = ({ faces, children }: { faces: Face[]; children: ReactNode[] }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let leave: (() => void) | null = null;
    let gone = false;
    import("./faces")
      .then(({ playFaces }) => {
        if (!gone) leave = playFaces(box.current!, [...box.current!.children] as HTMLElement[], faces);
      })
      .catch((error) => console.warn("The drawing did not load.", error));
    return () => {
      gone = true;
      leave?.();
    };
  }, [faces]);
  return (
    <div className="pp-panels" ref={box}>
      {children.map((text, i) => (
        <div className="pp-panel" key={i}>
          <div>
            <canvas aria-hidden="true" />
            {text}
          </div>
        </div>
      ))}
    </div>
  );
};
