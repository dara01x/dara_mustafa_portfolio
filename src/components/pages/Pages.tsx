// The pages below the hero, in the same look.
import { Fragment, useEffect, useRef } from "react";
import { Download, Mail, MapPin, Phone } from "lucide-react";
import { FaLinkedinIn } from "react-icons/fa6";
import { SiGithub } from "react-icons/si";
import resumePdf from "@/assets/Dara_Mustafa_Resume.pdf";
import { Letters } from "../hero/Letters";
import { createLettering } from "../hero/helmet/lettering";
import { goToSection } from "../hero/links";
import { Boards } from "./Boards";
import { Keyboard } from "./Keyboard";
import { Panels } from "./Panels";
import { Postcard } from "./Postcard";
import type { Open } from "./ProjectLink";
import { RaceLine } from "./RaceLine";
import { Wall } from "./Wall";
import { Wheel } from "./Wheel";
import { about, contact, roles, whole } from "./content";
import { useMedia } from "./media";
import { profiles } from "./profiles";
import { faces } from "./shows";
import "./pages.css";

const Title = ({ strong, light, children }: { strong: string; light: string; children?: string }) => (
  <div className="pp-title">
    <h2>
      <b>{strong}</b> {light}
      <i>.</i>
    </h2>
    {children && <p>{whole(children)}</p>}
  </div>
);

/** Wide and slanted, like the name in the hero, and its letters react to the cursor in the same way. */
const RacingTitle = ({ strong, light }: { strong: string; light: string }) => {
  const name = useRef<HTMLHeadingElement>(null);
  useEffect(() => createLettering({ root: name.current!.closest("section")!, name: name.current! }).dispose, []);
  return (
    <h2 className="pp-racing" ref={name} aria-label={`${strong} ${light}`}>
      <b aria-hidden="true">
        <Letters of={strong} />
      </b>{" "}
      <span aria-hidden="true">
        <Letters of={light} />
      </span>
      <i aria-hidden="true">.</i>
    </h2>
  );
};

export const AboutPage = () => (
  <section id="about" className="pp pp-about">
    <RacingTitle strong="About" light="me" />
    <Panels faces={faces}>
      {about.facts.map(({ value, name, more }) => (
        <dl key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
          {more && <dd className="is-more">{more}</dd>}
        </dl>
      ))}
    </Panels>
    <p className="pp-bio">
      <span>{whole(about.bio)}</span> {whole(about.more)}
    </p>
    {/* one list; on phones it runs along a band, which needs the same words again to have no end */}
    <div className="pp-now">
      <div>
        {[0, 1, 2].map((copy) => (
          <ul key={copy} aria-hidden={copy > 0 || undefined}>
            {about.now.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
    <div className="pp-four">
      {about.strengths.map(({ name, text }) => (
        <div key={name}>
          <div>
            <h3>{name}</h3>
            <p>{whole(text)}</p>
          </div>
        </div>
      ))}
    </div>
  </section>
);

export const ExperiencePage = () => (
  <section id="experience" className="pp pp-experience">
    <RaceLine name="Dara" />
    <Title strong="Professional" light="experience">
      Developer and instructor roles across software engineering and AI, from internship to leadership
    </Title>
    <ol>
      {roles.map((role) => (
        <li key={role.title}>
          <div>
            <h3>{role.title}</h3>
            <p className="pp-where">
              <b>{role.company}</b>{" "}
              <span>
                {role.type}, {role.place}
              </span>{" "}
              <span className={role.now ? "is-now" : ""}>{role.period}</span>
            </p>
            <ul>
              {role.did.map((text) => (
                <li key={text}>{whole(text)}</li>
              ))}
            </ul>
            <Words list={role.with} />
          </div>
        </li>
      ))}
    </ol>
  </section>
);

const Words = ({ list }: { list: string[] }) => (
  <ul className="pp-words">
    {list.map((word) => (
      <Fragment key={word}>
        <li>{word}</li>{" "}
      </Fragment>
    ))}
  </ul>
);

export const ProjectsPage = ({ onOpen }: Open) => (
  <section id="projects" className="pp pp-projects">
    <Title strong="All" light="projects">
      A showcase of my latest work in full-stack development, AI integration, and modern web applications
    </Title>
    <Boards onOpen={onOpen} />
  </section>
);

export const ClientsPage = () => (
  <section id="clients" className="pp pp-clients">
    <Title strong="Clients" light="& partners">
      I've had the privilege of working with diverse companies across various industries, delivering innovative solutions that drive
      business growth and digital transformation.
    </Title>
    <Wall />
  </section>
);

/** A keyboard where there is room for its keys, and a wheel that turns while scrolling on phones and small tablets. */
export const SkillsPage = () => {
  const isLarge = useMedia("(min-width: 1000px)");
  return (
    <section id="skills" className="pp pp-skills">
      <Title strong="Technical" light="skills">
        Technologies and tools I work with to build modern, scalable applications
      </Title>
      {isLarge ? <Keyboard /> : <Wheel />}
    </section>
  );
};

const ways = [
  { name: contact.email, href: `mailto:${contact.email}`, Icon: Mail },
  { name: contact.phone, href: `tel:${contact.phone.replace(/ /g, "")}`, Icon: Phone },
  { name: contact.place, Icon: MapPin },
  { name: "GitHub", href: contact.github, Icon: SiGithub },
  { name: "LinkedIn", href: contact.linkedin, Icon: FaLinkedinIn },
  { name: "Résumé", href: resumePdf, file: "Dara_Mustafa_Resume.pdf", Icon: Download },
];
export const ContactPage = ({ onSend, onGo }: { onSend: (form: FormData) => Promise<void>; onGo: (path: string) => void }) => (
  <section id="contact" className="pp pp-contact">
    <Title strong="Get" light="in touch">
      Ready to discuss your next project or just want to say hello? I'd love to hear from you.
    </Title>
    <Postcard onSend={onSend} />
    <ul className="pp-ways">
      {ways.map(({ name, href, file, Icon }) => (
        <li key={name}>
          {href ? (
            <a href={href} download={file} {...(href.startsWith("https:") && { target: "_blank", rel: "noopener noreferrer" })}>
              <Icon aria-hidden="true" /> {name}
            </a>
          ) : (
            <span>
              <Icon aria-hidden="true" /> {name}
            </span>
          )}
        </li>
      ))}
    </ul>
    <footer>
      <span>© 2026 Dara Mustafa Saleem</span>
      <nav aria-label="About Dara Mustafa">
        {profiles.map(({ lang, path, label }) => (
          <a
            key={lang}
            href={path}
            hrefLang={lang}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onGo(path);
            }}
          >
            {lang === "en" ? "About Dara" : label}
          </a>
        ))}
      </nav>
      <button type="button" onClick={() => goToSection("hero")}>
        Back to the top
      </button>
    </footer>
  </section>
);
