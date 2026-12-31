import { useEffect, useRef, useState } from "react";
import { goToSection, helmetLinks, prefersCalm } from "./links";
import "./helmet-hero.css";

const LAST_FRAME = 14; // robot-button.webp holds frames 0 (closed) to 14 (open)

/** A small helmet button that appears once the big helmet has scrolled away, and opens the same menu. */
export const HelmetMenu = () => {
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const picture = useRef<HTMLSpanElement>(null);
  const frame = useRef(LAST_FRAME);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [pointed, setPointed] = useState(false);
  const [here, setHere] = useState("");

  // Show it when most of the hero is out of view, and mark the section being read.
  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const away = new IntersectionObserver(
      (entries) => {
        const show = entries[entries.length - 1].intersectionRatio < 0.35; // the last one is the latest
        setVisible(show);
        if (!show) setOpen(false);
      },
      { threshold: [0, 0.35] },
    );
    away.observe(hero);

    const reading = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          setHere((id) => (isIntersecting ? target.id : id === target.id ? "" : id));
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    helmetLinks.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) reading.observe(section);
    });
    return () => {
      away.disconnect();
      reading.disconnect();
    };
  }, []);

  // Play the little helmet: it closes as it arrives, lifts its visor when pointed at, and opens with the menu.
  useEffect(() => {
    if (!visible) {
      frame.current = LAST_FRAME;
      return;
    }
    const goal = open ? LAST_FRAME : pointed ? 3 : 0;
    const show = () => {
      if (picture.current) picture.current.style.backgroundPositionX = `${(frame.current / LAST_FRAME) * 100}%`;
    };
    if (prefersCalm()) {
      frame.current = goal;
      show();
      return;
    }
    const timer = window.setInterval(() => {
      frame.current += Math.sign(goal - frame.current);
      show();
      if (frame.current === goal) window.clearInterval(timer);
    }, 42);
    return () => window.clearInterval(timer);
  }, [visible, open, pointed]);

  // Escape or a click elsewhere closes the menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="hm"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className={`hm-button ${visible ? "is-up" : ""}`}
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="helmet-menu"
        onClick={() => setOpen(!open)}
        onPointerEnter={(e) => setPointed(e.pointerType === "mouse")}
        onPointerLeave={() => setPointed(false)}
      >
        <span ref={picture} />
      </button>
      <nav id="helmet-menu" className={`hm-panel ${open ? "is-up" : ""}`} aria-label="Menu">
        {helmetLinks.map(({ id, name, part }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={here === id || undefined}
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              goToSection(id);
            }}
          >
            {name}
            <small>{part}</small>
          </a>
        ))}
      </nav>
    </div>
  );
};
