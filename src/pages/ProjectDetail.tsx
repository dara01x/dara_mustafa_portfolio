import { useLayoutEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Lost } from "@/components/pages/Lost";
import { ProjectPage } from "@/components/pages/ProjectPage";
import { paintOver } from "@/components/pages/wipe";
import { works } from "@/components/pages/works";
import { SEO } from "@/components/SEO";
import { projectPath } from "@/seo/paths";

export const ProjectDetail = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const project = works.find((work) => work.slug === slug);
  const goHome = (to: string) => paintOver(() => navigate("/", { state: { to } }));

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  if (!project)
    return (
      <>
        <SEO />
        <Lost what="Project" back="All projects" onBack={() => goHome("projects")} />
      </>
    );
  return (
    <>
      <SEO path={projectPath(slug)} />
      <ProjectPage key={slug} work={project} onOpen={(next) => paintOver(() => navigate(projectPath(next)))} onClose={goHome} />
    </>
  );
};

export default ProjectDetail;
