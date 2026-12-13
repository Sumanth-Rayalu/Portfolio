import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { assetRoot, readingPoint, stages } from '../config/cinematic'
import { createRenderer } from './canvas'
import { decodeFrame, FrameQueue } from './frame-cache'
import { nearestFrame, parseManifest } from './manifest'
import { presentation, sourceTime, timeline } from './timeline'

gsap.registerPlugin(ScrollTrigger)

export type Destination = 'opening' | 'sequence' | 'identity' | 'chapter'

const comparison = import.meta.env.DEV && new URLSearchParams(location.search).get('sequence') === 'full'
const posterRoot = comparison ? '/artifacts/comparison' : assetRoot

export function poster(name: 'opening' | 'final', mobile: boolean) {
  return `${posterRoot}/posters/${name}-${mobile && !comparison ? 'mobile' : 'desktop'}.webp`
}

function child<ElementType extends HTMLElement = HTMLElement>(parent: HTMLElement, selector: string) {
  return parent.querySelector<ElementType>(selector)!
}

export function mountScene(rail: HTMLElement, mobile: boolean, reduced: boolean) {
  const stage = child(rail, '.stage')
  const alreadyOpen = stage.dataset.phase === 'ready'
  const canvas = child<HTMLCanvasElement>(stage, 'canvas')
  const fallback = child<HTMLImageElement>(stage, '.scene-poster')
  const identity = child(stage, '.identity')
  const heading = child(identity, 'h1')
  const chapter = child(stage, '.chapter')
  const frame = child(stage, '.viewport-frame')
  const status = child(stage, '.stage-name')
  const readout = child(stage, '.scroll-readout')
  const meter = child(stage, '.foot-progress')
  const railMarker = child(stage, '.rail-marker')
  const next = child<HTMLButtonElement>(stage, '.continue-button')
  const loading = child(stage, '.loading')
  const loadMeter = child(loading, '[role="progressbar"]')
  const loadValue = child(loading, '[data-load-value]')
  const gate = child(stage, '.awakening')
  const gatePanels = gate.querySelectorAll('.gate')
  const controls = child(stage, '.scene-controls')
  const pointerLabel = child(stage, '.rail-label')
  const controller = new AbortController()
  const renderFrame = reduced ? null : createRenderer(canvas, mobile)

  let queue: FrameQueue | undefined
  let points: ReturnType<typeof timeline> | undefined
  let data: ReturnType<typeof parseManifest> | undefined
  let mode = reduced || !renderFrame ? 'static' : 'cinematic'
  let phase = ''
  let progress = -1
  let direction = 1
  let requested = -1
  let dirty = true
  let resized = true
  let paints = 0
  let readiness = 0
  let currentStage = ''
  let currentPercent = -1
  let currentPoster = 'opening'
  let loadingTween: gsap.core.Timeline | undefined
  let trigger: ScrollTrigger | undefined
  let lenis: Lenis | undefined
  let resizeObserver: ResizeObserver | undefined
  let contextLost = false

  const reveal = gsap.timeline({ paused: true })
  reveal.fromTo(identity.querySelectorAll('[data-reveal]'), { opacity: 0, y: mobile ? 8 : 14 }, {
    opacity: 1, y: 0, duration: 0.58, stagger: 0.072, ease: 'power2.out',
  })

  function phaseTo(value: string) {
    phase = value
    stage.dataset.phase = value
  }

  function updateLoading() {
    const percent = Math.round(++readiness / 3 * 100)
    loadMeter.style.setProperty('--loaded', String(percent / 100))
    loadMeter.setAttribute('aria-valuenow', String(percent))
    loadValue.textContent = `${percent}%`
  }

  function sync(p: number) {
    if (progress === p) return
    if (progress >= 0) direction = p < progress ? -1 : 1
    progress = p
    const state = presentation(p)
    const posterName = p >= 0.65 ? 'final' : 'opening'
    if (posterName !== currentPoster) {
      currentPoster = posterName
      fallback.src = poster(posterName, mobile)
    }
    stage.dataset.progress = p.toFixed(4)
    const label = stages.reduce((label, stage) => p >= stage.start ? stage.label : label, stages[0].label)
    if (label !== currentStage) {
      currentStage = label
      status.textContent = label
    }
    const percent = Math.round(p * 100)
    if (percent !== currentPercent) {
      currentPercent = percent
      readout.textContent = String(percent).padStart(2, '0') + '%'
    }
    meter.style.setProperty('--scroll', String(p))
    railMarker.style.setProperty('--scroll', String(p))
    reveal.progress(state.entrance)
    gsap.set(identity, { opacity: state.opacity, y: state.lift })
    identity.inert = p <= 0.65 || p >= 0.95
    gsap.set(chapter, { y: 0, yPercent: 100 * (1 - state.chapter) })
    chapter.inert = state.chapter < 0.99
    gsap.set(frame, { opacity: 1 - (1 - state.opacity) * 0.32 })
    controls.inert = state.chapter >= 0.99
    controls.style.opacity = String(1 - state.chapter)
    next.dataset.destination = p >= 0.65 ? 'chapter' : 'sequence'
    next.ariaLabel = p >= 0.65 ? 'Continue to chapter two' : 'Begin scrolling through the cinematic sequence'
  }

  function draw() {
    if (!queue || !data || !points || !renderFrame || document.hidden || contextLost) return
    const index = nearestFrame(data.frames, sourceTime(progress, points))
    if (index !== requested) {
      requested = index
      queue.seek(index, direction, mobile ? 5 : 9)
      dirty = true
    }
    if (!dirty) return
    dirty = false
    const closest = queue.cache.nearest(index, data.frames)
    // Keep the last painted pixels during network gaps, even after cache eviction.
    if (closest < 0 || (closest === queue.displayed && !resized)) return
    if (queue.displayed < 0 && Math.abs(data.frames[closest].time - data.frames[index].time) > 1) return
    const image = queue.cache.get(closest)
    try {
      if (image && renderFrame(image)) {
        resized = false
        queue.displayed = closest
        canvas.dataset.frame = String(closest)
        canvas.dataset.sourceTime = data.frames[closest].time.toFixed(6)
        canvas.dataset.paints = String(++paints)
        canvas.dataset.cacheBytes = String(queue.peakBytes)
        canvas.dataset.requests = String(queue.requests)
      }
    } catch {
      canvas.removeAttribute('data-frame')
    }
  }

  function tick(seconds: number) {
    if (document.hidden) return
    lenis?.raf(seconds * 1000)
    draw()
  }

  function visibility() {
    queue?.pause(document.hidden)
    if (!document.hidden) {
      resized = dirty = true
      ScrollTrigger.update()
    }
  }

  function loseContext(event: Event) {
    event.preventDefault()
    contextLost = true
    canvas.removeAttribute('data-frame')
  }

  function restoreContext() {
    contextLost = false
    resized = dirty = true
  }

  function synchronize() {
    if (trigger) sync(trigger.progress)
  }

  function startScroll() {
    if (!mobile) {
      lenis = new Lenis({ lerp: 0.18, smoothWheel: true, syncTouch: false, autoRaf: false })
      lenis.on('scroll', ScrollTrigger.update)
    }
    trigger = ScrollTrigger.create({
      trigger: rail, start: 'top top', end: () => `+=${rail.offsetHeight - stage.offsetHeight}`,
      onUpdate: synchronize,
      onRefresh: (self) => sync(self.progress),
    })
    sync(trigger.progress)
    resizeObserver = new ResizeObserver(() => { resized = dirty = true })
    resizeObserver.observe(canvas)
    document.addEventListener('visibilitychange', visibility)
    canvas.addEventListener('contextlost', loseContext)
    canvas.addEventListener('contextrestored', restoreContext)
    gsap.ticker.add(tick)
  }

  function stopScroll() {
    gsap.ticker.remove(tick)
    resizeObserver?.disconnect()
    trigger?.kill()
    trigger = undefined
    lenis?.destroy()
    lenis = undefined
    document.removeEventListener('visibilitychange', visibility)
    canvas.removeEventListener('contextlost', loseContext)
    canvas.removeEventListener('contextrestored', restoreContext)
  }

  function staticView() {
    mode = 'static'
    rail.dataset.mode = mode
    stopScroll()
    queue?.destroy()
    fallback.src = poster('final', mobile)
    gsap.set([identity, chapter, frame, ...identity.querySelectorAll('[data-reveal]')], { clearProps: 'all' })
    identity.inert = chapter.inert = controls.inert = false
    controls.style.opacity = ''
    phaseTo('ready')
  }

  function unlock(immediate = false) {
    if (phase === 'ready') return
    loadingTween?.kill()
    if (immediate) {
      gsap.set([loading, gate], { autoAlpha: 0 })
      phaseTo('ready')
      return
    }
    phaseTo('awakening')
    loadingTween = gsap.timeline({ onComplete: () => phaseTo('ready') })
      .to(loading, { autoAlpha: 0, duration: 0.48, ease: 'power2.out' })
      .to(gate.querySelectorAll('.gate-seal, .gate-seam'), { opacity: 0, duration: 0.65 }, 0.42)
      .to(gatePanels[0], { xPercent: -102, rotateY: -19, duration: 1.48, ease: 'power2.inOut' }, 0.75)
      .to(gatePanels[1], { xPercent: 102, rotateY: 19, duration: 1.48, ease: 'power2.inOut' }, 0.75)
      .set(gate, { autoAlpha: 0 })
  }

  async function load() {
    const boot = AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)])
    const variant = mobile ? 'mobile' : 'desktop'
    try {
      const manifest = fetch(`${posterRoot}/manifest.json`, { signal: boot }).then(async (response) => {
        if (!response.ok) throw new Error('Manifest unavailable.')
        const parsed = parseManifest(await response.json())
        updateLoading()
        return parsed
      })
      const opening = decodeFrame(poster('opening', mobile), boot).then((surface) => {
        surface.close()
        updateLoading()
        return true
      }).catch(() => false)
      data = await manifest
      if (controller.signal.aborted) return
      points = timeline(data.milestones)
      queue = new FrameQueue(data.frames, variant, () => { dirty = true }, mobile ? 3 : 4,
        data.dimensions[variant], (mobile ? 56 : 128) * 1024 ** 2)
      const first = await decodeFrame(data.frames[0][variant], boot).catch(() => null)
      if (controller.signal.aborted) {
        first?.close()
        return
      }
      const hasPoster = await opening
      if (controller.signal.aborted) {
        first?.close()
        return
      }
      if (!first && !hasPoster) throw new Error('Opening imagery unavailable.')
      // The poster can cover a failed frame request while the queue works ahead.
      if (first) queue.cache.insert(0, first)
      updateLoading()
      if (!hasPoster) updateLoading()
      draw()
      unlock(progress > 0.002 || phase === 'ready')
      const final = new Image()
      final.fetchPriority = 'low'
      final.src = poster('final', mobile)
    } catch {
      if (!controller.signal.aborted) staticView()
    }
  }

  function parallax(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || phase !== 'ready') return
    const offset = (event.clientY / window.innerHeight - 0.5) * 8
    gsap.to(pointerLabel, { y: offset, duration: 0.25, overwrite: 'auto' })
  }

  function resetPointer() {
    gsap.to(pointerLabel, { y: 0, duration: 0.25, overwrite: 'auto' })
  }

  if (mode === 'static') staticView()
  else {
    rail.dataset.mode = mode
    if (alreadyOpen) unlock(true)
    else phaseTo('loading')
    startScroll()
    void load()
    if (!mobile) {
      stage.addEventListener('pointermove', parallax)
      stage.addEventListener('pointerleave', resetPointer)
    }
  }

  return {
    navigate(destination: Destination) {
      if (mode === 'static') {
        if (destination === 'opening') {
          window.scrollTo({ top: 0, behavior: 'instant' })
          child<HTMLButtonElement>(stage, '.skip').focus({ preventScroll: true })
          return
        }
        const target = destination === 'chapter' ? chapter : heading
        target.scrollIntoView({ block: 'start' })
        target.focus({ preventScroll: true })
        return
      }
      if (!trigger) return
      unlock(true)
      const positions = { opening: 0, sequence: 0.11, identity: readingPoint, chapter: 1 }
      const position = positions[destination]
      const target = Math.ceil(trigger.start + (trigger.end - trigger.start) * position)
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true })
      else window.scrollTo({ top: target, behavior: 'instant' })
      ScrollTrigger.update()
      sync(position)
      if (destination === 'identity') heading.focus({ preventScroll: true })
      if (destination === 'chapter') chapter.focus({ preventScroll: true })
      if (destination === 'opening') child<HTMLButtonElement>(stage, '.skip').focus({ preventScroll: true })
    },
    destroy() {
      controller.abort()
      stopScroll()
      loadingTween?.kill()
      reveal.kill()
      queue?.destroy()
      gsap.killTweensOf(pointerLabel)
      stage.removeEventListener('pointermove', parallax)
      stage.removeEventListener('pointerleave', resetPointer)
      canvas.removeAttribute('data-frame')
      gsap.set([loading, gate, ...gatePanels, ...gate.querySelectorAll('.gate-seal, .gate-seam'), identity,
        chapter, frame, pointerLabel, ...identity.querySelectorAll('[data-reveal]')], { clearProps: 'all' })
    },
  }
}
