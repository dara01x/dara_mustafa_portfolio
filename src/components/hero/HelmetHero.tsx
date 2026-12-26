import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowDown, ArrowDownRight, ArrowUpRight, Download, MapPin } from "lucide-react";
import resumePdf from "@/assets/Dara_Mustafa_Resume.pdf";
import stillImage from "@/assets/helmet/helmet-still.webp";
import { goToSection, helmetLinks } from "./links";
import { measureDial } from "./helmet/dial";
import type { Helmet } from "./helmet/scene";
import "./helmet-hero.css";

const goTo = (id: string) => (e: MouseEvent) => {
  e.preventDefault(); // the router owns the address after "#"
  goToSection(id);
};

/** The 144 marks of the dial, on a circle with radius 100. The long ones stand every 30 degrees. */
const marks = (from: number, to: number, wanted: (i: number) => boolean) =>
  Array.from({ length: 144 }, (_, i) => i)
    .filter(wanted)
    .map((i) => {
      const a = (i / 144) * Math.PI * 2;
      const at = (r: number) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
      return `M${at(from)}L${at(to)}`;
    })
    .join("");
const SHORT_MARKS = marks(98.5, 95.4, (i) => i % 12 !== 0);
const LONG_MARKS = marks(98.5, 90, (i) => i % 12 === 0 && i % 36 !== 0) + marks(98.5, 87.5, (i) => i % 36 === 0);
const CROSSHAIR = marks(98.5, 110, (i) => i % 36 === 0);

export const HelmetHero = () => {
  const root = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const arc = useRef<SVGCircleElement>(null);
  const slider = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const nav = useRef<HTMLElement>(null);
  const [no3d, setNo3d] = useState(false);

  // Loads the 3D helmet once the hero is on screen. Until then, or without 3D, the menu is a plain row of links.
  useEffect(() => {
    const el = root.current!;
    const pieces = {
      root: el,
      header: header.current!,
      text: text.current!,
      footer: footer.current!,
      slider: slider.current!,
    };
    let gone = false;
    let helmet: Helmet | null = null;
    const showPlainMenu = window.setTimeout(() => el.classList.add("is-plain"), 4500);

    // the dial is there from the start, before the helmet has loaded
    const place = () => measureDial(pieces);
    const resize = new ResizeObserver(place);
    [el, pieces.header, pieces.text, pieces.footer].forEach((piece) => resize.observe(piece));
    place();
    el.classList.add("is-in");

    const start = async () => {
      try {
        const { createHelmet } = await import("./helmet/scene");
        if (gone) return;
        helmet = await createHelmet({
          ...pieces,
          canvas: canvas.current!,
          lines: lines.current!,
          arc: arc.current!,
          range: range.current!,
          links: [...nav.current!.querySelectorAll("a")],
        });
        if (gone) return helmet.dispose();
        window.clearTimeout(showPlainMenu);
        el.classList.remove("is-plain");
        el.classList.add("is-ready");
        resize.disconnect(); // the scene keeps the layout from here on
      } catch (error) {
        if (gone) return;
        console.warn("No 3D here, showing a still picture.", error);
        window.clearTimeout(showPlainMenu);
        el.classList.add("is-plain");
        setNo3d(true);
      }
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
      resize.disconnect();
      window.clearTimeout(showPlainMenu);
      helmet?.dispose();
    };
  }, []);

  return (
    <section id="hero" className="hh" ref={root}>
      <header className="hh-header" ref={header}>
        <a href="#/" onClick={goTo("hero")} aria-label="Dara Mustafa, home" className="hh-logo">
          <svg viewBox="0 0 1086 440" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M232 0H652L720 165L902 0H1086L877 440H722L827 210L644 357L594 210L505 390Q492 412 470 420L402 440H0ZM312 118L215 325H372L470 118Z"
            />
          </svg>
        </a>
        <a href="#/" onClick={goTo("contact")} className="hh-underlined">
          Let’s talk <ArrowUpRight aria-hidden="true" />
        </a>
      </header>

      <div className="hh-middle">
        <div className="hh-text" ref={text}>
          <p className="hh-role">Full-stack engineer &amp; CTO</p>
          <h1>
            <span className="hh-row">
              <span>Dara</span>
            </span>{" "}
            <span className="hh-row">
              <span>
                Mustafa<i>.</i>
              </span>
            </span>
          </h1>
          <p className="hh-intro">
            I build interfaces, backend systems and AI tools. <span>Currently CTO at Gulsher Group.</span>
          </p>
          <div className="hh-buttons">
            <a href="#/" onClick={goTo("projects")} className="hh-pill">
              View my work <ArrowDownRight aria-hidden="true" />
            </a>
            <a href={resumePdf} download="Dara_Mustafa_Resume.pdf" className="hh-underlined">
              Résumé <Download aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="hh-shadow" />
      <svg className="hh-dial" viewBox="-115 -115 230 230" aria-hidden="true">
        <path d={CROSSHAIR} className="hh-crosshair" />
        <path d={SHORT_MARKS + LONG_MARKS} />
        <circle ref={arc} r="100" pathLength="360" transform="rotate(-86.5)" />
      </svg>
      {no3d ? (
        <img className="hh-still" src={stillImage} alt="A bone-white and orange armoured robot head" />
      ) : (
        <>
          <canvas
            ref={canvas}
            className="hh-canvas"
            role="img"
            aria-label="A bone-white and orange armoured robot head. It comes apart, and its parts lead to the pages."
          />
          <svg ref={lines} className="hh-lines" aria-hidden="true" />
        </>
      )}
      <div className="hh-slider" ref={slider}>
        <span aria-hidden="true">Assembled</span>
        <input ref={range} type="range" min="0" max="100" defaultValue="100" aria-label="Take the helmet apart" />
        <span aria-hidden="true">Exploded</span>
      </div>

      <footer className="hh-footer" ref={footer}>
        <span>
          <MapPin aria-hidden="true" /> Duhok, Iraq
        </span>
        <nav ref={nav} aria-label="Main">
          {helmetLinks.map(({ id, name }) => (
            <a key={id} className="hh-link" data-id={id} href="#/" onClick={goTo(id)}>
              {name} <ArrowUpRight aria-hidden="true" />
            </a>
          ))}
        </nav>
        <a href="#/" onClick={goTo("about")}>
          Scroll to explore <ArrowDown aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
};
