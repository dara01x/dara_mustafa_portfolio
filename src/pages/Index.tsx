import { useLayoutEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { HelmetHero } from "@/components/hero/HelmetHero";
import { HelmetMenu } from "@/components/hero/HelmetMenu";
import { AboutPage, ClientsPage, ContactPage, ExperiencePage, ProjectsPage, SkillsPage } from "@/components/pages/Pages";
import { sendMessage } from "@/components/pages/send";
import { paintOver } from "@/components/pages/wipe";
import { SEO } from "@/components/SEO";
import { StructuredData } from "@/components/StructuredData";
import { PerformanceMonitor } from "@/components/PerformanceMonitor";

/** Where the visitor was when a project was opened, to come back to the same place. */
let place = 0;

const Index = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  // Coming back from a project: straight to where it was opened, or to the page that was asked for.
  useLayoutEffect(() => {
    const section = document.getElementById(state?.to ?? "");
    const top = section && !(state.to === "projects" && place) ? section.getBoundingClientRect().top + window.scrollY : place;
    place = 0;
    if (top) window.scrollTo({ top, behavior: "instant" });
    // only once: a reload stays where the visitor is
    if (section) window.history.replaceState({ ...window.history.state, usr: null }, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the page appears
  }, []);

  const open = (slug: string) => {
    paintOver(() => {
      place = window.scrollY;
      navigate(`/project/${slug}`);
    });
  };
  return (
    <>
      <SEO />
      <StructuredData />
      <PerformanceMonitor />
      <HelmetMenu />
      <main>
        <HelmetHero />
        <AboutPage />
        <ExperiencePage />
        <ProjectsPage onOpen={open} />
        <ClientsPage />
        <SkillsPage />
        <ContactPage onSend={sendMessage} />
      </main>
    </>
  );
};

export default Index;
