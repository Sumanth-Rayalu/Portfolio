import type { mountIntroduction } from './introduction'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { cinematicRoot, readingPoint } from '../config/cinematic'
import { createRenderer } from './canvas'
import { decodeFrame, FrameQueue } from './frame-cache'
import { nearestFrame, parseManifest } from './manifest'
import { presentation, sourceTime, timeline } from './timeline'

gsap.registerPlugin(ScrollTrigger)

export type Destination = 'opening' | 'identity'

const comparison = import.meta.env.DEV && new URLSearchParams(location.search).get('sequence') === 'full'
const rootFor = (light: boolean) => comparison && !light ? '/artifacts/comparison' : cinematicRoot(light)

export function poster(name: 'opening' | 'final', mobile: boolean, light = false) {
  return `${rootFor(light)}/posters/${name}-${mobile && (!comparison || light) ? 'mobile' : 'desktop'}.webp`
}

function child<ElementType extends HTMLElement = HTMLElement>(parent: HTMLElement, selector: string) {
  return parent.querySelector<ElementType>(selector)!
}

export function mountScene(rail: HTMLElement, mobile: boolean, reduced: boolean, intro: ReturnType<typeof mountIntroduction>) {
  const stage = child(rail, '.stage')
  const canvas = child<HTMLCanvasElement>(stage, '.cinematic-canvas')
  const fallback = child<HTMLImageElement>(stage, '.scene-poster')
  const identity = child(stage, '.identity')
  const heading = child(identity, 'h1')
  const chapter = child(rail.nextElementSibling as HTMLElement, '.identity-spread')
  const skip = child<HTMLButtonElement>(stage, '.skip')
  const controller = new AbortController()
  const renderFrame = reduced ? null : createRenderer(canvas, mobile)

  let light = document.documentElement.dataset.theme === 'aether'
  const variant = mobile ? 'mobile' : 'desktop'
  let queue: FrameQueue | undefined
  let points: ReturnType<typeof timeline> | undefined
  let data: ReturnType<typeof parseManifest> | undefined
  let mode = reduced || !renderFrame ? 'static' : 'cinematic'
  let progress = -1
  let direction = 1
  let requested = -1
  let dirty = true
  let resized = true
  let paints = 0
  let currentPoster = 'opening'
  let trigger: ScrollTrigger | undefined
  let lenis: Lenis | undefined
  let resizeObserver: ResizeObserver | undefined
  let contextLost = false

  const reveal = gsap.timeline({ paused: true })
  reveal.fromTo(identity.querySelectorAll('[data-reveal]'), { opacity: 0, y: mobile ? 8 : 14 }, {
    opacity: 1, y: 0, duration: 0.58, stagger: 0.072, ease: 'power2.out',
  })

  function sync(p: number) {
    const state = presentation(p)
    const height = stage.offsetHeight
    // The chapter overlaps the rail's last viewport in document flow. Offset
    // it during the handoff to preserve the original viewport-relative rise.
    const naturalTop = rail.getBoundingClientRect().bottom - height
    const offset = p < 1 ? Math.max(0, height * (1 - state.chapter) - naturalTop) : 0
    gsap.set(chapter, { y: offset })
    if (progress === p) return
    if (progress >= 0) direction = p < progress ? -1 : 1
    progress = p
    const posterName = p >= 0.65 ? 'final' : 'opening'
    if (posterName !== currentPoster) {
      currentPoster = posterName
      fallback.src = poster(posterName, mobile, light)
    }
    stage.dataset.progress = p.toFixed(4)
    reveal.progress(state.entrance)
    gsap.set(identity, { opacity: state.opacity, y: state.lift })
    identity.inert = p <= 0.65 || p >= 0.95
    chapter.inert = state.chapter < 0.99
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
        canvas.dataset.sequence = light ? 'aether' : 'obsidian'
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
      lenis = new Lenis({ lerp: 0.18, smoothWheel: true, syncTouch: false, autoRaf: false, prevent: () => document.documentElement.hasAttribute('data-intro-lock') || document.documentElement.hasAttribute('data-igris-lock') })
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
    fallback.src = poster('final', mobile, light)
    gsap.set([identity, chapter, ...identity.querySelectorAll('[data-reveal]')], { clearProps: 'all' })
    identity.inert = chapter.inert = false
  }

  async function load() {
    const started = performance.now()
    const boot = AbortSignal.any([controller.signal, AbortSignal.timeout(18_000)])
    try {
      let prepared = 0
      function assetReady(weight: number) {
        prepared += weight
        if (!controller.signal.aborted) intro.prepare(prepared)
      }
      const manifest = fetch(`${rootFor(light)}/manifest.json`, { signal: boot }).then(async (response) => {
        if (!response.ok) throw new Error('Manifest unavailable.')
        const parsed = parseManifest(await response.json())
        assetReady(.35)
        return parsed
      })
      const opening = decodeFrame(poster('opening', mobile, light), boot).then((surface) => {
        surface.close()
        assetReady(.25)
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
      if (!first || !hasPoster) {
        first?.close()
        throw new Error('Opening imagery unavailable.')
      }
      queue.cache.insert(0, first)
      if (progress <= .002 && !renderFrame?.(first)) throw new Error('First frame unavailable.')
      draw()
      const warm = performance.getEntriesByName(new URL(data.frames[0][variant], location.href).href)
        .some(entry => (entry as PerformanceResourceTiming).decodedBodySize > 0 && (entry as PerformanceResourceTiming).transferSize === 0)
      const cacheKey = 'psr-opening-ready-' + rootFor(light) + '-' + variant
      let quickReturn = false
      try {
        quickReturn = sessionStorage.getItem(cacheKey) === '1' && performance.now() - started < 500
        sessionStorage.setItem(cacheKey, '1')
      } catch {
        // Browsers with storage disabled can still use resource timing.
      }
      intro.prepare(1, warm || quickReturn)
      const final = new Image()
      final.fetchPriority = 'low'
      final.src = poster('final', mobile, light)
    } catch {
      if (!controller.signal.aborted) { staticView(); intro.fail() }
    }
  }

  let initialLoad: Promise<void> | undefined
  intro.prepare(0)
  if (mode === 'static') {
    staticView()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(18000)])
    decodeFrame(poster('final', mobile, light), signal).then(frame => {
      frame.close()
      if (!controller.signal.aborted) intro.prepare(1)
    }).catch(() => { if (!controller.signal.aborted) intro.fail() })
  } else {
    rail.dataset.mode = mode
    startScroll()
    initialLoad = load()
  }

  return {
    async prepareTheme(nextLight: boolean, replay: boolean) {
      await initialLoad
      const boot = AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)])
      if (mode === 'static') {
        const url = poster('final', mobile, nextLight)
        const image = await decodeFrame(url, boot)
        image.close()
        return () => { light = nextLight; fallback.src = url }
      }
      const response = await fetch(`${rootFor(nextLight)}/manifest.json`, { signal: boot })
      if (!response.ok) throw new Error('Destination cinematic manifest unavailable.')
      const destination = parseManifest(await response.json())
      const destinationPoints = timeline(destination.milestones)
      const index = nearestFrame(destination.frames, sourceTime(replay ? 0 : progress, destinationPoints))
      const image = await decodeFrame(destination.frames[index][variant], boot)
      return () => {
        if (controller.signal.aborted) { image.close(); return }
        light = nextLight
        queue?.destroy()
        data = destination
        points = destinationPoints
        queue = new FrameQueue(data.frames, variant, () => { dirty = true }, mobile ? 3 : 4,
          data.dimensions[variant], (mobile ? 56 : 128) * 1024 ** 2)
        queue.cache.insert(index, image)
        if (replay && trigger) {
          if (lenis) lenis.scrollTo(trigger.start, { immediate: true, force: true })
          else window.scrollTo({ top: trigger.start, behavior: 'instant' })
          ScrollTrigger.update()
          sync(0)
        }
        fallback.src = poster(progress >= .65 ? 'final' : 'opening', mobile, light)
        requested = -1
        dirty = resized = true
        draw()
      }
    },
    navigate(destination: Destination) {
      intro.skip()
      if (mode === 'static') {
        if (destination === 'opening') {
          window.scrollTo({ top: 0, behavior: 'instant' })
          skip.focus({ preventScroll: true })
          return
        }
        heading.scrollIntoView({ block: 'center' })
        heading.focus({ preventScroll: true })
        return
      }
      if (!trigger) return
      const position = destination === 'identity' ? readingPoint : 0
      const target = Math.ceil(trigger.start + (trigger.end - trigger.start) * position)
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true })
      else window.scrollTo({ top: target, behavior: 'instant' })
      ScrollTrigger.update()
      sync(position)
      const focusTarget = destination === 'identity' ? heading : skip
      focusTarget.focus({ preventScroll: true })
    },
    destroy() {
      controller.abort()
      stopScroll()
      reveal.kill()
      queue?.destroy()
      canvas.removeAttribute('data-frame')
      gsap.set([identity,
        chapter, ...identity.querySelectorAll('[data-reveal]')], { clearProps: 'all' })
    },
  }
}
