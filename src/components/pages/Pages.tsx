// The pages below the hero, in the same look: one part of the helmet for each of them.
import { Fragment, useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowUpRight, Boxes, Brain, Download, Eye, Webhook, Workflow } from "lucide-react";
import type { IconType } from "react-icons";
import {
  SiAdobeillustrator, SiAdobephotoshop, SiCanva, SiCplusplus, SiCss3, SiDocker, SiExpress, SiFigma, SiFirebase, SiGit,
  SiGithubactions, SiHtml5, SiJavascript, SiMongodb, SiNestjs, SiNextdotjs, SiNodedotjs, SiOpencv, SiPhp, SiPostgresql,
  SiPostman, SiPython, SiPytorch, SiReact, SiScikitlearn, SiSupabase, SiTailwindcss, SiTypescript, SiVite,
} from "react-icons/si";
import resumePdf from "@/assets/Dara_Mustafa_Resume.pdf";
import { Letters } from "../hero/Letters";
import { createLettering } from "../hero/helmet/lettering";
import { goToSection } from "../hero/links";
import { Panels } from "./Panels";
import { PartView } from "./PartView";
import type { Open } from "./ProjectLink";
import { RaceLine } from "./RaceLine";
import { Ride } from "./Ride";
import { about, clients, contact, roles, whole } from "./content";
import { pic } from "./pic";
import * as shows from "./shows";
import type { Player } from "./stage";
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
    <Panels faces={shows.faces}>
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
    <Title strong="Featured" light="projects">
      A showcase of my latest work in full-stack development, AI integration, and modern web applications
    </Title>
    <Ride name="Dara" onOpen={onOpen} />
  </section>
);

export const ClientsPage = () => (
  <section id="clients" className="pp pp-clients is-dark">
    <div className="pp-ears">
      <PartView show={shows.ears} />
      <PartView show={shows.ears} className="is-mirrored" />
      <Title strong="Clients" light="& partners">
        I've had the privilege of working with diverse companies across various industries, delivering innovative solutions that drive
        business growth and digital transformation.
      </Title>
    </div>
    <ul className="pp-logos">
      {clients.map(({ name, field, logo }) => (
        <li key={name}>
          <img {...pic(`/clients_logos/${logo}`)} alt="" loading="lazy" decoding="async" />
          <b>{name}</b>
          {field}
        </li>
      ))}
    </ul>
  </section>
);

const skills: { name: string; list: [string, IconType | typeof Brain][] }[] = [
  { name: "Languages", list: [["JavaScript", SiJavascript], ["TypeScript", SiTypescript], ["Python", SiPython], ["PHP", SiPhp], ["C++", SiCplusplus]] },
  { name: "Frontend", list: [["React", SiReact], ["Next.js", SiNextdotjs], ["HTML5", SiHtml5], ["CSS3", SiCss3], ["Tailwind CSS", SiTailwindcss]] },
  {
    name: "Backend",
    list: [
      ["Node.js", SiNodedotjs], ["NestJS", SiNestjs], ["Express.js", SiExpress], ["REST APIs", Webhook],
      ["PostgreSQL", SiPostgresql], ["MongoDB", SiMongodb], ["Firebase", SiFirebase], ["Supabase", SiSupabase],
    ],
  },
  {
    name: "AI/ML & computer vision",
    list: [["PyTorch", SiPytorch], ["OpenCV", SiOpencv], ["Scikit-learn", SiScikitlearn], ["Deep Learning", Brain], ["Computer Vision", Eye]],
  },
  {
    name: "DevOps & cloud",
    list: [
      ["Git", SiGit], ["GitHub Actions", SiGithubactions], ["Postman", SiPostman], ["Docker", SiDocker], ["CI/CD", Workflow],
      ["Microservices", Boxes], ["Vite", SiVite],
    ],
  },
  { name: "Design", list: [["Figma", SiFigma], ["Photoshop", SiAdobephotoshop], ["Illustrator", SiAdobeillustrator], ["Canva", SiCanva]] },
];

export const SkillsPage = () => (
  <section id="skills" className="pp pp-skills">
    <PartView show={shows.gears}>
      <div className="pp-dial" data-dial />
    </PartView>
    <Title strong="Technical" light="skills">
      Technologies and tools I work with to build modern, scalable applications
    </Title>
    <dl className="pp-tools">
      {skills.map(({ name, list }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>
            <ul>
              {list.map(([tool, Icon]) => (
                <li key={tool}>
                  <Icon aria-hidden="true" /> {tool}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  </section>
);

export const ContactPage = ({ onSend }: { onSend: (form: FormData) => Promise<void> }) => {
  const player = useRef<Pick<Player, "talk"> | null>(null);
  const [state, setState] = useState<"" | "sending" | "sent" | "failed">("");
  const send = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const form = e.currentTarget.form!;
    if (state === "sending" || !form.reportValidity()) return;
    setState("sending");
    try {
      await onSend(new FormData(form));
      form.reset();
      setState("sent");
    } catch (error) {
      console.error("The message was not sent.", error);
      setState("failed");
    }
  };
  return (
    <section id="contact" className="pp pp-contact">
      <PartView show={shows.voice} player={player}>
        <div className="pp-dial" data-dial />
      </PartView>
      <Title strong="Get" light="in touch">
        Ready to discuss your next project or just want to say hello? I'd love to hear from you.
      </Title>
      <div className="pp-talk">
        <div>
          <p>
            I'm always interested in new opportunities, freelance projects, or just connecting with fellow developers. Whether you have a
            project in mind or want to discuss the latest in web development, feel free to reach out.
          </p>
          <dl>
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={`tel:${contact.phone.replace(/ /g, "")}`}>{contact.phone}</a>
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{contact.place}</dd>
            </div>
          </dl>
          <p className="pp-links">
            <a href={contact.github} target="_blank" rel="noopener noreferrer" className="pp-link">
              GitHub <ArrowUpRight aria-hidden="true" />
            </a>
            <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" className="pp-link">
              LinkedIn <ArrowUpRight aria-hidden="true" />
            </a>
            <a href={resumePdf} download="Dara_Mustafa_Resume.pdf" className="pp-link">
              Résumé <Download aria-hidden="true" />
            </a>
          </p>
        </div>
        <form onInput={() => player.current?.talk()}>
          <label htmlFor="pp-name">Name</label>
          <input id="pp-name" name="name" autoComplete="name" placeholder="Your full name" required />
          <label htmlFor="pp-email">Email</label>
          <input id="pp-email" name="email" type="email" autoComplete="email" placeholder="your.email@example.com" required />
          <label htmlFor="pp-subject">Subject (optional)</label>
          <input id="pp-subject" name="subject" placeholder="What's this about?" />
          <label htmlFor="pp-message">Message</label>
          <textarea id="pp-message" name="message" rows={4} placeholder="Tell me about your project or just say hello" required />
          <button type="submit" onClick={send} aria-disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : "Send message"} <ArrowUpRight aria-hidden="true" />
          </button>
          <p role="status">
            {state === "sent" && "Thank you for your message. I'll get back to you soon."}
            {state === "failed" && (
              <>
                Your message could not be sent. Please try again or write to <a href={`mailto:${contact.email}`}>{contact.email}</a>.
              </>
            )}
          </p>
        </form>
      </div>
      <footer>
        <span>© 2026 Dara Mustafa Saleem</span>
        <button type="button" className="pp-link" onClick={() => goToSection("hero")}>
          Back to the top
        </button>
      </footer>
    </section>
  );
};
