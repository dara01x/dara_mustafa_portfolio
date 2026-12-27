import { useLayoutEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ProjectPage } from "@/components/pages/Pages";
import { SEO } from "@/components/SEO";
import { projectsData } from "@/data/projects";

export const ProjectDetail = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const project = projectsData.find((p) => p.slug === slug);
  const goHome = (to: string) => navigate("/", { state: { to } });

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  if (!project)
    return (
      <main className="pp pp-project">
        <header>
          <button type="button" onClick={() => goHome("projects")} className="pp-link">
            <ArrowLeft aria-hidden="true" /> All projects
          </button>
        </header>
        <div className="pp-title">
          <h1>Project not found</h1>
        </div>
      </main>
    );
  return (
    <>
      <SEO
        title={`${project.title} - Dara Mustafa`}
        description={project.description}
        keywords={`${project.technologies.join(", ")}, portfolio project`}
      />
      <ProjectPage slug={slug} onOpen={(next) => navigate(`/project/${next}`)} onClose={goHome} />
    </>
  );
};

export default ProjectDetail;
