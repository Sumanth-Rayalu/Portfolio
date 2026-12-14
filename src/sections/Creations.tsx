import { Chapter } from '../components/Chapter'
import { projects, type Project } from '../config/portfolio'

function ProjectNotes({ project }: { project: Project }) {
  return <div className="project-notes">{project.title && <p className="project-title">{project.title}</p>}
    {project.description.map(p => <p key={p}>{p}</p>)}
    {project.tech && <ul className="inline-list tech" aria-label="Technologies">{project.tech.map(t => <li key={t}>{t}</li>)}</ul>}
    {project.status && <p className="status">{project.status}</p>}
    {project.repo && <a href={project.repo} aria-label={project.name + ' repository'}>Repository ↗</a>}
    {project.live && <a href={project.live}>Live demo ↗</a>}
  </div>
}

export function Creations() {
  const [flagship, voice, multimedia, ...archive] = projects
  return <Chapter chapter="creations">
    <article className="flagship"><div><h3>{flagship.name}</h3><ProjectNotes project={flagship} /></div>
      <figure><img loading="lazy" src="/exhibition/aivcs-hub.jpg" alt="AIVCS web hub showing its workspace introduction and sign-in screen" width="1440" height="900" /><figcaption>AIVCS web hub</figcaption></figure></article>
    <div className="featured-pair">{[voice, multimedia].map(p => <article key={p.name}><h3>{p.name}</h3><ProjectNotes project={p} /></article>)}</div>
    <h3 className="archive-heading">Project archive</h3>
    {archive.map((p,i) => <details key={p.name} className="archive-entry"><summary><span className="serial">{String(i+4).padStart(2,'0')}</span>{p.name}<span className="toggle" aria-hidden="true" /></summary><ProjectNotes project={p} /></details>)}
  </Chapter>
}
