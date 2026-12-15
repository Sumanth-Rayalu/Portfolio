import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Chapter } from '../components/Chapter'
import { projects, type Project } from '../config/portfolio'
import { projectDomains, projectMedia } from '../config/project-media'
import '../styles/creations.css'

const Scene = lazy(() => import('./CreationsScene'))
class SceneBoundary extends Component<{
  children: ReactNode
  fallback: ReactNode
}> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function ProjectNotes({ project }: { project: Project }) {
  return (
    <div className="project-notes">
      {project.title && <p className="project-title">{project.title}</p>}
      {project.description.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {project.tech && (
        <ul className="inline-list tech" aria-label="Technologies">
          {project.tech.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      {project.status && <p className="status">{project.status}</p>}
      {project.repo && (
        <a href={project.repo} aria-label={project.name + ' repository'}>
          Repository ↗
        </a>
      )}
      {project.live && <a href={project.live}>Live demo ↗</a>}
    </div>
  )
}

export function Creations() {
  const track = useRef<HTMLDivElement>(null),
    progress = useRef(0),
    openControl = useRef<HTMLDivElement>(null),
    back = useRef<HTMLButtonElement>(null)
  const [current, setCurrent] = useState(0),
    [selected, select] = useState<number | null>(null)
  const [foreground, setForeground] = useState<number | null>(null)
  const [active, setActive] = useState(false),
    [entered, setEntered] = useState(false)
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const element = track.current!,
      media = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => {
      setActive(visible && !document.hidden)
      if (visible) setEntered(true)
      setReduced(media.matches)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(element)
    const scroll = () => {
      const bounds = element.getBoundingClientRect()
      const ratio = Math.max(
        0,
        Math.min(1, -bounds.top / Math.max(1, bounds.height - innerHeight)),
      )
      const distance = bounds.bottom - innerHeight
      const fade = Math.max(0, Math.min(1, 1 + distance / Math.max(1, innerHeight * .55)))
      element.closest<HTMLElement>('.creations-spread')?.style.setProperty(
        '--creations-visibility',
        media.matches ? '1' : String(fade * fade * (3 - 2 * fade)),
      )
      progress.current = ratio * (projects.length - 1)
      setCurrent(Math.round(progress.current))
    }
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', scroll)
    document.addEventListener('visibilitychange', sync)
    media.addEventListener('change', sync)
    media.addEventListener('change', scroll)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', scroll)
      document.removeEventListener('visibilitychange', sync)
      media.removeEventListener('change', sync)
      media.removeEventListener('change', scroll)
    }
  }, [])
  useEffect(() => {
    if (selected === null) return
    back.current?.focus({ preventScroll: true })
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        select(null)
        requestAnimationFrame(() =>
          openControl.current?.focus({ preventScroll: true }),
        )
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [selected])
  const open = (index: number) => {
    select(index)
  }
  const index = selected ?? (reduced ? current : (foreground ?? current)),
    project = projects[index],
    media = projectMedia[index]
  const fallback = (
    <div
      className="creations-static"
      role="button"
      tabIndex={0}
      aria-label={project.name}
      onClick={() => open(index)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          open(index)
        }
      }}
    >
      {media && <img src={media.src} alt={media.alt} />}
      <span>{project.name}</span>
    </div>
  )
  return (
    <Chapter chapter="creations">
      <div className="creations-track" ref={track}>
        <div className="creations-viewport" data-detail={selected !== null}>
          <div
            className="creations-scene"
            ref={openControl}
            tabIndex={0}
            aria-label={`Open ${project.name}`}
            onKeyDown={(event) => {
              if (
                event.target === event.currentTarget &&
                selected === null &&
                (event.key === 'Enter' || event.key === ' ')
              ) {
                event.preventDefault()
                open(index)
              }
            }}
          >
            {entered && !reduced ? (
              <SceneBoundary fallback={fallback}>
                <Suspense fallback={fallback}>
                  <Scene
                    progress={progress}
                    active={active}
                    selected={selected}
                    onOpen={open}
                    onForeground={setForeground}
                  />
                </Suspense>
              </SceneBoundary>
            ) : (
              fallback
            )}
          </div>
          {selected === null ? (
            <div className="creations-caption" key={project.name}>
              <h3>{project.name}</h3>
              <p>{project.title ?? project.description[0]}</p>
              <p className="creations-domains">
                {projectDomains[project.name]?.join(' ? ')}
              </p>
            </div>
          ) : (
            <>
              {media && (
                <img
                  className="creations-feature"
                  src={media.src}
                  alt={media.alt}
                />
              )}
              <section className="creations-details" aria-label={project.name}>
                <button
                  ref={back}
                  onClick={() => {
                    select(null)
                    requestAnimationFrame(() =>
                      openControl.current?.focus({ preventScroll: true }),
                    )
                  }}
                >
                  ← Back to projects
                </button>
                <h3>{project.name}</h3>
                <ProjectNotes project={project} />
              </section>
            </>
          )}
        </div>
      </div>
    </Chapter>
  )
}
