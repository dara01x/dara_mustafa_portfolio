import emailjs from "@emailjs/browser";

/** Sends the contact form with EmailJS. The keys come from the .env file (see .env.example). */
export const sendMessage = async (form: FormData) => {
  const read = (name: string) => String(form.get(name) ?? "").trim();
  const env = import.meta.env;
  await emailjs.send(
    env.VITE_EMAILJS_SERVICE_ID || "service_xxxxxxx",
    env.VITE_EMAILJS_TEMPLATE_ID || "template_xxxxxxx",
    {
      from_name: read("name"),
      from_email: read("email"),
      subject: read("subject") || "New Contact Form Message",
      message: read("message"),
      to_name: "Dara Mustafa",
      reply_to: read("email"),
    },
    env.VITE_EMAILJS_PUBLIC_KEY || "your_public_key",
  );
};
