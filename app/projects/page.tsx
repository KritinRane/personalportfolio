import type { Metadata } from "next";
import ProjectVisual from "@/components/ProjectVisual";
import { projects } from "@/lib/data";

export const metadata: Metadata = { title: "Projects" };

export default function Projects() {
  return (
    <main className="inner-page projects-page">
      <div className="page-heading"><h1>Projects</h1></div>
      <div className="project-list">
        {projects.map((project, index) => (
          <article className="project-entry" key={project.name}>
            {project.url ? <a className="project-visual-link" href={project.url} target="_blank" rel="noreferrer" aria-label={`View ${project.name}`}><ProjectVisual project={project}/></a> : <ProjectVisual project={project}/>}
            <div className="project-copy">
              <p className="project-period">{project.period}</p>
              <h2>{project.url ? <a href={project.url} target="_blank" rel="noreferrer">{project.name} ↗</a> : project.name}</h2>
              {project.badge && <p className="project-badge">{project.badge}</p>}
              <p className="project-description">{project.description}</p>
              {index === 0 && <p className="project-detail"><span>Retrieval evaluation</span>An evaluation framework measures how precisely the system retrieves relevant campus reviews.</p>}
              <div className="project-tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
