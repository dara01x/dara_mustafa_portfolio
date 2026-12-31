import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
import resumePdf from "@/assets/Dara_Mustafa_Resume.pdf";
import stillImage from "@/assets/helmet/robot-still.webp";
import { goToSection, helmetLinks } from "./links";
import { Letters } from "./Letters";
import { measureDial } from "./helmet/dial";
import { createLettering } from "./helmet/lettering";
import type { Helmet } from "./helmet/scene";
import { hero, loadFile } from "./helmet/shape";
import "./helmet-hero.css";

const goTo = (id: string) => (e: MouseEvent) => {
  e.preventDefault(); // glides there instead, and keeps the address as it is
  goToSection(id);
};

/** "I build ..." */
const WORDS = ["interfaces", "backend systems", "AI tools"];

export const HelmetHero = () => {
  const root = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const name = useRef<HTMLHeadingElement>(null);
  const footer = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const nav = useRef<HTMLElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const [no3d, setNo3d] = useState(false);

  useEffect(() => createLettering({ root: root.current!, name: name.current!, word: word.current!, words: WORDS }).dispose, []);

  // Loads the 3D helmet once the hero is on screen. Until then, or without 3D, the menu is a plain row of links.
  useEffect(() => {
    const el = root.current!;
    const pieces = {
      root: el,
      header: header.current!,
      name: name.current!,
      footer: footer.current!,
      links: [...nav.current!.querySelectorAll("a")],
    };
    let gone = false;
    let helmet: Helmet | null = null;
    const showPlainMenu = window.setTimeout(() => el.classList.add("is-plain"), 4500);

    // the links have their places from the start, before the helmet has loaded
    const place = () => measureDial(pieces);
    const resize = new ResizeObserver(place);
    [el, pieces.header, pieces.name, pieces.footer].forEach((piece) => resize.observe(piece));
    place();
    el.classList.add("is-in");

    const giveUp = () => {
      window.clearTimeout(showPlainMenu);
      el.classList.remove("is-ready");
      el.classList.add("is-plain");
      place();
      setNo3d(true);
    };
    const start = async () => {
      loadFile().catch(() => undefined); // together with the code that draws it, not after it
      try {
        const { createHelmet } = await import("./helmet/scene");
        if (gone) return;
        helmet = await createHelmet({
          ...pieces,
          canvas: canvas.current!,
          onLost: () => {
            helmet?.dispose();
            helmet = null;
            giveUp();
          },
        });
        if (gone) return helmet.dispose();
        window.clearTimeout(showPlainMenu);
        el.classList.remove("is-plain");
        el.classList.add("is-ready");
        resize.disconnect(); // the scene keeps the layout from here on
      } catch (error) {
        if (gone) return;
        console.warn("No 3D here, showing a still picture.", error);
        giveUp();
      }
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      hero.ready = start();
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
        <a href="#hero" onClick={goTo("hero")} aria-label="Dara Mustafa, home" className="hh-logo">
          <svg viewBox="0 0 1086 440" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M232 0H652L720 165L902 0H1086L877 440H722L827 210L644 357L594 210L505 390Q492 412 470 420L402 440H0ZM312 118L215 325H372L470 118Z"
            />
          </svg>
        </a>
        <a href="#contact" onClick={goTo("contact")} className="hh-underlined">
          Let’s talk <ArrowUpRight aria-hidden="true" />
        </a>
      </header>

      <h1 ref={name} aria-label="Dara Mustafa">
        <b aria-hidden="true"><Letters of="Dara" /></b> <span aria-hidden="true"><Letters of="Mustafa" /></span>
        <i aria-hidden="true">.</i>
      </h1>

      {no3d ? (
        <img className="hh-still" src={stillImage} alt="A bone-white armoured robot with orange wings, in front of an orange brush stroke" />
      ) : (
        <canvas
          ref={canvas}
          className="hh-canvas"
          role="img"
          aria-label="A bone-white armoured robot with orange wings. Its head comes apart, and the parts lead to the pages."
        />
      )}

      <footer className="hh-footer" ref={footer}>
        <p className="hh-intro">
          <span className="hh-read">I build interfaces, backend systems and AI tools.</span>
          <span className="hh-build" aria-hidden="true">
            I build <span ref={word}>interfaces</span>
          </span>
          <span className="hh-now">Currently CTO at Gulsher Group.</span>
        </p>
        <div className="hh-buttons">
          <a href="#projects" onClick={goTo("projects")} className="hh-pill">
            View my work <ArrowDownRight aria-hidden="true" />
          </a>
          <a href={resumePdf} download="Dara_Mustafa_Resume.pdf" className="hh-quiet">
            Résumé <Download aria-hidden="true" />
          </a>
        </div>
        <nav ref={nav} aria-label="Main">
          {helmetLinks.map(({ id, name }) => (
            <a key={id} className="hh-link" data-id={id} href={`#${id}`} onClick={goTo(id)}>
              <span>
                {name} <ArrowUpRight aria-hidden="true" />
              </span>
            </a>
          ))}
        </nav>
        <a className="hh-scroll" href="#about" onClick={goTo("about")}>
          Scroll to explore
          <i aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
};
