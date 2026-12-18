import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import './styles/theme.css'

const palettes = {
  obsidian: { light: false, background: '#080809', surface: '#0b0b0d', text: '#e8e8ec', muted: '#c6c4c9', accent: '#f00000', energy: '#fc0e54', crystal: '#74515d', deep: '#810d2a', white: '#ffffff' },
  aether: { light: true, background: '#FAFAFC', surface: '#E8EEF7', text: '#10203A', muted: '#64748B', accent: '#2563EB', energy: '#38BDF8', crystal: '#60A5FA', deep: '#1E3A8A', white: '#FFFFFF' },
} as const
type Theme = keyof typeof palettes
const ThemeContext = createContext<(typeof palettes)[Theme]>(palettes.obsidian)
export const useTheme = () => useContext(ThemeContext)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    try { return localStorage.getItem('psr-theme') === 'aether' ? 'aether' : 'obsidian' }
    catch { return 'obsidian' }
  })
  const switching = useRef(false)
  const palette = palettes[theme]
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    for (const [key, value] of Object.entries(palette)) {
      if (typeof value === 'string') document.documentElement.style.setProperty('--theme-' + key, value)
    }
    try { localStorage.setItem('psr-theme', theme) } catch { /* Storage may be unavailable. */ }
  }, [theme, palette])

  async function toggle(button: HTMLButtonElement) {
    if (switching.current) return
    const next = theme === 'aether' ? 'obsidian' : 'aether'
    const rect = button.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const frames = [0, radius].map(r => ({ clipPath: 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)' }))
    const update = () => flushSync(() => setTheme(next))
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { update(); return }
    switching.current = true
    try {
      if (document.startViewTransition) {
        const transition = document.startViewTransition(update)
        await transition.ready
        document.documentElement.animate(frames, {
          duration: 1000, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)',
        })
        await transition.finished
      } else {
        const veil = document.createElement('div')
        veil.className = 'theme-veil'
        veil.style.background = 'radial-gradient(circle at ' + x + 'px ' + y + 'px, transparent var(--theme-radius), ' + palette.background + ' calc(var(--theme-radius) + 16px))'
        document.body.append(veil)
        try {
          update()
          await veil.animate([{ '--theme-radius': '0px' }, { '--theme-radius': radius + 'px' }],
            { duration: 1000, easing: 'ease-in-out', fill: 'forwards' }).finished
        } finally { veil.remove() }
      }
    } catch { update() }
    finally { switching.current = false }
  }

  return <ThemeContext.Provider value={palette}>
    <ThemeAction.Provider value={toggle}>
      {children}
      <ThemeToggle />
    </ThemeAction.Provider>
  </ThemeContext.Provider>
}

const ThemeAction = createContext<(button: HTMLButtonElement) => void>(() => {})

export function ThemeToggle() {
  const palette = useTheme()
  const toggle = useContext(ThemeAction)
  return (
    <button type="button" className="theme-toggle" aria-label={palette.light ? 'Switch to Obsidian theme' : 'Switch to Aether theme'}
      onClick={event => void toggle(event.currentTarget)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        {palette.light ? <path d="M20.5 15A8.5 8.5 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z" /> :
          <><circle cx="12" cy="12" r="4" /><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1m0-15.6-2.1 2.1M6.3 17.7l-2.1 2.1" /></>}
      </svg>
    </button>
  )
}
