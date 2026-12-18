import { useTheme } from '../../../theme'
﻿import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import GlowCursor from './GlowCursor'
import './GlobalGlowCursor.css'

export default function GlobalGlowCursor({ enabled = true }: { enabled?: boolean }) {
  const theme = useTheme()
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    const pointer = matchMedia('(any-hover: hover) and (any-pointer: fine)')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const stage = document.querySelector('#arrival .stage')
    const update = () => setAvailable(pointer.matches && !motion.matches &&
      stage?.getAttribute('data-phase') === 'ready')
    const intro = new MutationObserver(update)
    if (stage) intro.observe(stage, { attributes: true, attributeFilter: ['data-phase'] })
    pointer.addEventListener('change', update)
    motion.addEventListener('change', update)
    update()
    return () => {
      intro.disconnect()
      pointer.removeEventListener('change', update)
      motion.removeEventListener('change', update)
    }
  }, [])

  if (!enabled || !available) return null

  return createPortal(
    <div className="global-glow-cursor" aria-hidden="true">
      <GlowCursor color={theme.light ? '#38BDF8' : theme.accent} secondaryColor={theme.light ? '#38BDF8' : undefined} intensity={1.3} trailWidth={3} linger={1.4}
        glow={1.2} hotspot={0.8} followSpeed={0.6} grain={0} clickBurst
        quality="high" theme={theme.light ? 'light' : 'dark'} blendMode={theme.light ? 'normal' : 'screen'} maxDevicePixelRatio={2}
        excludeSelector=".identity-portrait" enabled />
    </div>,
    document.body,
  )
}
