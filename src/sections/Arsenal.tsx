import { ThemeToggle } from '../theme'
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Chapter } from '../components/Chapter'
import { arsenalDomains as domains } from '../config/arsenal-domains'
import '../styles/arsenal.css'
const GlassStream = lazy(() => import('./GlassStream'))
class GlassFallback extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export function Arsenal() {
  const stage = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLDialogElement>(null)
  const controls = useRef<(HTMLButtonElement | null)[]>([])
  const [entered, setEntered] = useState(false),
    [active, setActive] = useState(false),
    [reduced, setReduced] = useState(false)
  const [selected, select] = useState<number | null>(null),
    [hover, setHover] = useState<number | null>(null)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => {
      setReduced(motion.matches)
      setActive(visible && !document.hidden)
      if (visible) setEntered(true)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(stage.current!)
    sync()
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  useEffect(() => {
    if (selected !== null) panel.current?.showModal()
  }, [selected])
  const closing = useRef(false)
  async function closeDomain() {
    const dialog = panel.current
    if (!dialog?.open || closing.current) return
    closing.current = true
    if (!reduced) {
      const fade = dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 160,
        easing: 'ease-out',
      })
      try {
        await fade.finished
      } catch {
        /* An interrupted animation still closes the dialog. */
      }
    }
    dialog.close()
    select(null)
    if (selected !== null)
      controls.current[selected]?.focus({ preventScroll: true })
    closing.current = false
  }
  const domain = selected === null ? null : domains[selected]
  return (
    <Chapter chapter="arsenal">
      <div ref={stage} className="glass-stage">
        {entered && !reduced && (
          <GlassFallback>
            <Suspense fallback={null}>
              <GlassStream
                active={active}
                selected={selected}
                onSelect={select}
                onHover={setHover}
              />
            </Suspense>
          </GlassFallback>
        )}
      </div>
      <div className="glass-controls">
        {hover !== null && <p className="glass-caption">{domains[hover].name}</p>}
        <nav aria-label="Technical domains">
          {domains.map((d, i) => (
            <button
              key={d.id}
              ref={(el) => {
                controls.current[i] = el
              }}
              aria-label={d.name}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              aria-haspopup="dialog"
              aria-controls="domain-panel"
              onClick={() => select(i)}
            >
              {d.symbol}
            </button>
          ))}
        </nav>
      </div>
      <dialog
        className="domain-panel"
        ref={panel}
        id="domain-panel"
        aria-labelledby="domain-title"
        onCancel={(event) => {
          event.preventDefault()
          void closeDomain()
        }}
      >
        {domain && (
          <>
            <button autoFocus onClick={closeDomain}>
              Close
            </button>
            <ThemeToggle />
            <h3 id="domain-title">{domain.name}</h3>
            <ul>
              {domain.skills.map((skill, index) => (
                <li
                  key={skill}
                  style={
                    {
                      '--arrival': Math.min(index, 10) * 22 + 'ms',
                    } as CSSProperties
                  }
                >
                  {skill}
                </li>
              ))}
            </ul>
          </>
        )}
      </dialog>
    </Chapter>
  )
}
