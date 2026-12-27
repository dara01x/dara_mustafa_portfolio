import { useEffect, useRef, type ReactNode, type Ref } from "react";
import { play, type Player, type Show } from "./stage";

interface PartViewProps {
  show: Show;
  className?: string;
  /** Gets the controls once it runs. */
  player?: Ref<Player>;
  children?: ReactNode;
}

/** A part of the helmet in its dial. The labels inside with data-point get a line to that point of the part. */
export const PartView = ({ show, className = "", player, children }: PartViewProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const made = play(box.current!, canvas.current!, show);
    if (typeof player === "function") player(made);
    else if (player) (player as { current: Player | null }).current = made;
    return made.dispose;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the show never changes
  }, []);
  return (
    <div className={`pp-part ${className}`} ref={box}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
};
