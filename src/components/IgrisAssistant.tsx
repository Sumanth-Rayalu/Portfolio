import { useEffect, useRef, useState } from 'react'
import CrystalizedBall from './CrystalizedBall/CrystalizedBall'
import './IgrisAssistant.css'

interface IgrisAssistantProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function IgrisAssistant({ open, onOpenChange }: IgrisAssistantProps) {
  const [ready, setReady] = useState(false)
  const [supported] = useState(() => {
    try {
      const context = document.createElement('canvas').getContext('webgl2')
      context?.getExtension('WEBGL_lose_context')?.loseContext()
      return Boolean(context)
    } catch {
      return false
    }
  })
  const trigger = useRef<HTMLButtonElement>(null)
  const scroll = useRef(0)
  const backdrop = useRef<HTMLDivElement>(null)
  const origin = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const layer = backdrop.current
    const orb = trigger.current
    if (!layer || !orb) return
    if (open) {
      const rect = orb.getBoundingClientRect()
      origin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    }
    const { x, y } = origin.current
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const circle = (size: number) => ({ clipPath: `circle(${size}px at ${x}px ${y}px)` })
    const animation = layer.animate(open ? [circle(0), circle(radius)] : [circle(radius), circle(0)], {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520,
      easing: 'ease-in-out', fill: 'forwards',
    })
    return () => animation.cancel()
  }, [open, ready])

  useEffect(() => {
    const stage = document.querySelector('#arrival .stage')
    const update = () => setReady(stage?.getAttribute('data-phase') === 'ready')
    const observer = new MutationObserver(update)
    if (stage) observer.observe(stage, { attributes: true, attributeFilter: ['data-phase'] })
    update()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    scroll.current = window.scrollY
    const triggerElement = trigger.current
    const root = document.documentElement
    const priorOverflow = root.style.overflow
    root.dataset.igrisLock = ''
    root.style.overflow = 'hidden'
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false)
    }
    window.addEventListener('keydown', keydown)
    return () => {
      window.removeEventListener('keydown', keydown)
      root.style.overflow = priorOverflow
      delete root.dataset.igrisLock
      window.scrollTo({ top: scroll.current, behavior: 'instant' })
      triggerElement?.focus({ preventScroll: true })
    }
  }, [open, onOpenChange])

  if (!ready || !supported) return null

  return (
    <div className={`igris${open ? ' igris--open' : ''}`}>
      <div ref={backdrop} className="igris__backdrop" aria-hidden="true" onClick={() => onOpenChange(false)} />
      <button ref={trigger} type="button" className="igris__orb" aria-label={open ? 'IGRIS assistant active. Press Escape or click outside to close' : 'Open IGRIS assistant'} aria-expanded={open} onClick={() => { if (!open) onOpenChange(true) }}>
        <CrystalizedBall preset="ember" theme="dark" color="#E31335" size={0.7} particleCount={18000} fill={0.66} motion="rise" glow={0.95} crackle={1} sparks={0.85} interactive hoverStrength={0.85} intro={false} opaqueInterior />
      </button>
    </div>
  )
}
