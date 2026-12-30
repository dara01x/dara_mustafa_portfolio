import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import stamp from "@/assets/helmet/robot-stamp.webp";
import { contact } from "./content";
import { useMedia } from "./media";

/** What the post office puts on the stamp. */
const Postmark = () => (
  <svg className="pp-mark" viewBox="0 0 240 110" aria-hidden="true">
    <defs>
      <path id="pp-ring" d="M17 55a38 38 0 1 1 76 0a38 38 0 1 1 -76 0" />
    </defs>
    <g>
      <circle cx="55" cy="55" r="51" />
      <circle cx="55" cy="55" r="29" />
      {[27, 41, 55, 69, 83].map((y) => (
        <path key={y} d={`M110 ${y}q11 -9 22 0t22 0t22 0t22 0t22 0t22 0`} />
      ))}
    </g>
    <text className="is-ring">
      <textPath href="#pp-ring" startOffset="2%">
        DUHOK · IRAQ · DUHOK · IRAQ ·
      </textPath>
    </text>
    <text x="55" y="53">
      SENT
    </text>
    <text x="55" y="68">
      {new Date().getFullYear()}
    </text>
  </svg>
);
const Field = ({ id, name, children }: { id: string; name: string; children: ReactNode }) => (
  <div className="pp-field">
    <label htmlFor={id}>{name}</label>
    {children}
  </div>
);

/**
 * The form is a postcard: the message on the left, who it is from on the right. Once it is sent it gets its postmark
 * and stays as it is; changing it makes a new one of it.
 */
export const Postcard = ({ onSend }: { onSend: (form: FormData) => Promise<void> }) => {
  const box = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<"" | "sending" | "sent" | "failed">("");
  const isWide = useMedia("(min-width: 760px)");
  // The drawing code loads after the page itself, so it never holds up the text.
  useEffect(() => {
    let leave: (() => void) | null = null;
    let gone = false;
    import("./swoosh")
      .then(({ swoosh }) => {
        const form = box.current!;
        if (!gone) leave = swoosh(form.querySelector("canvas")!, form.querySelector<HTMLElement>(".pp-card")!);
      })
      .catch((error) => console.warn("The drawing did not load.", error));
    return () => {
      gone = true;
      leave?.();
    };
  }, []);
  const send = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const form = e.currentTarget.form!;
    if (state === "sending" || state === "sent" || !form.reportValidity()) return;
    setState("sending");
    try {
      await onSend(new FormData(form));
      setState("sent");
    } catch (error) {
      console.error("The message was not sent.", error);
      setState("failed");
    }
  };
  // changed while it is on its way: it is still that message that is sent
  const change = () => setState((was) => (was === "sending" ? was : ""));

  const message = (
    <div className="pp-write" key="message">
      <Field id="pp-message" name="Message">
        <textarea id="pp-message" name="message" rows={5} placeholder="Tell me about your project or just say hello" required />
      </Field>
    </div>
  );
  const address = (
    <div className="pp-address" key="address">
      <p>
        <span>To</span>
        <b>Dara Mustafa</b>
        {contact.place}
      </p>
      <div className="pp-stamp">
        <img src={stamp} alt="" width="332" height="372" loading="lazy" decoding="async" />
      </div>
      {state === "sent" && <Postmark />}
      <div>
        <Field id="pp-name" name="From">
          <input id="pp-name" name="name" autoComplete="name" placeholder="Your full name" required />
        </Field>
        <Field id="pp-email" name="Email">
          <input id="pp-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </Field>
        <Field id="pp-subject" name="Subject">
          <input id="pp-subject" name="subject" placeholder="Optional" />
        </Field>
      </div>
    </div>
  );
  return (
    <form className="pp-mail" ref={box} onInput={change}>
      <canvas aria-hidden="true" />
      {/* in the order in which it is read, also for the keyboard */}
      <div className="pp-card">{isWide ? [message, address] : [address, message]}</div>
      <button type="submit" onClick={send} aria-disabled={state === "sending" || state === "sent"}>
        {state === "sending" ? "Sending…" : state === "sent" ? "Sent" : "Send message"}{" "}
        {state === "sent" ? <Check aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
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
  );
};
