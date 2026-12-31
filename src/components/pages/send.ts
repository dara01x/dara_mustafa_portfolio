import emailjs from "@emailjs/browser";

/**
 * The EmailJS account that delivers the contact form. These three are no secrets: every browser that sends the form sees
 * them. Other ones can be given in the .env file (see .env.example). The private key never belongs in here.
 */
const env = import.meta.env;
const SERVICE = env.VITE_EMAILJS_SERVICE_ID || "service_0syx6pi";
const TEMPLATE = env.VITE_EMAILJS_TEMPLATE_ID || "template_e28hgpm";
const PUBLIC_KEY = env.VITE_EMAILJS_PUBLIC_KEY || "dO3w1v-UUjFHBZHa8";

/** Sends the contact form with EmailJS. */
export const sendMessage = async (form: FormData) => {
  const read = (name: string) => String(form.get(name) ?? "").trim();
  await emailjs.send(
    SERVICE,
    TEMPLATE,
    {
      from_name: read("name"),
      from_email: read("email"),
      subject: read("subject") || "New Contact Form Message",
      message: read("message"),
      to_name: "Dara Mustafa",
      reply_to: read("email"),
    },
    PUBLIC_KEY,
  );
};
