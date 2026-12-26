import { useEffect, useRef, useState, type MouseEvent } from "react";
import stillImage from "@/assets/helmet/helmet-still.webp";
import { goToSection, helmetLinks } from "./links";
import { measureArea } from "./helmet/area";
import type { Helmet } from "./helmet/scene";
import "./helmet-hero.css";

const goTo = (id: string) => (e: MouseEvent) => {
  e.preventDefault(); // the router owns the address after "#"
  goToSection(id);
};

export const HelmetHero = () => {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const bar = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const helmet = useRef<Helmet | null>(null);
  const [open, setOpen] = useState(false);
  const [no3d, setNo3d] = useState(false);

  // Loads the 3D helmet once the hero is on screen. Until then, or without 3D, the menu is a plain row of links.
  useEffect(() => {
    const el = root.current!;
    let gone = false;
    const showText = window.setTimeout(() => el.classList.add("is-in"), 900);
    const showPlainMenu = window.setTimeout(() => el.classList.add("is-plain"), 4500);

    const start = async () => {
      try {
        const { createHelmet } = await import("./helmet/scene");
        if (gone) return;
        const made = await createHelmet({
          root: el,
          canvas: canvas.current!,
          lines: lines.current!,
          bar: bar.current!,
          text: text.current!,
          links: [...nav.current!.querySelectorAll("a")],
          onOpenChange: setOpen,
        });
        if (gone) return made.dispose();
        helmet.current = made;
        window.clearTimeout(showPlainMenu);
        el.classList.remove("is-plain");
      } catch (error) {
        if (gone) return;
        console.warn("No 3D here, showing a still picture.", error);
        window.clearTimeout(showPlainMenu);
        el.classList.add("is-plain");
        setNo3d(true);
      }
      el.classList.add("is-in");
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      start();
    });
    seen.observe(el);

    return () => {
      gone = true;
      seen.disconnect();
      window.clearTimeout(showText);
      window.clearTimeout(showPlainMenu);
      helmet.current?.dispose();
      helmet.current = null;
    };
  }, []);

  // The still picture stands in the same clear area as the 3D helmet.
  useEffect(() => {
    if (!no3d) return;
    const place = () => measureArea(root.current!, bar.current!, text.current!);
    place();
    const resize = new ResizeObserver(place);
    [root.current!, bar.current!, text.current!].forEach((el) => resize.observe(el));
    return () => resize.disconnect();
  }, [no3d]);

  return (
    <section id="hero" className="hh" ref={root}>
      {no3d ? (
        <img className="hh-still" src={stillImage} alt="An orange armoured robot head" />
      ) : (
        <>
          <canvas
            ref={canvas}
            className="hh-canvas"
            role="img"
            aria-label="An orange armoured robot head. It opens, and each part leads to a page."
          />
          <svg ref={lines} className="hh-lines" aria-hidden="true" />
        </>
      )}

      <header className="hh-bar" ref={bar}>
        <a href="#/" onClick={goTo("hero")}>
          Dara Mustafa
        </a>
      </header>

      <div className="hh-text" ref={text}>
        <h1>
          <span className="sr-only">Dara Mustafa: </span>
          <span className="hh-row">
            <span>I build</span>
          </span>{" "}
          <span className="hh-row">
            <span>every part</span>
          </span>
        </h1>
        <p>
          <b>Full-stack and AI developer.</b> From the screen people touch to the model behind it. CTO at Gulsher Group,
          based in Duhok.
        </p>
        <div className="hh-buttons">
          <a href="#/" onClick={goTo("projects")}>
            See my projects
          </a>
          {!no3d && (
            <button type="button" aria-pressed={open} onClick={() => helmet.current?.toggle()}>
              {open ? "Close it" : "Open it up"}
            </button>
          )}
        </div>
      </div>

      <nav className="hh-nav" ref={nav} aria-label="Main">
        {helmetLinks.map(({ id, name, part }) => (
          <a key={id} className="hh-link" data-id={id} href="#/" onClick={goTo(id)}>
            {name}
            <small>{part}</small>
          </a>
        ))}
      </nav>
    </section>
  );
};
