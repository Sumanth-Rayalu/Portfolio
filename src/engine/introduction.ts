import gsap from 'gsap'
import { letterProgress, particleSurface } from './particles'

export type IntroState = 'LOADING' | 'PSR_FORMATION' | 'AWAKENING' | 'DOORS_CLOSED' | 'DOORS_OPENING' | 'HOME_AVATAR' | 'PORTFOLIO'
type Surface = ReturnType<typeof particleSurface>

const stops = [[0,0],[500,10],[1800,33],[3100,66],[4400,90],[5000,100]]
function choreographed(time: number) {
  for (let i = 1; i < stops.length; i++) {
    const [end, percent] = stops[i]
    const [start, from] = stops[i-1]
    if (time < end) return from + (percent - from) * (time - start) / (end - start)
  }
  return 100
}

export function mountIntroduction(rail: HTMLElement) {
  const stage = rail.querySelector<HTMLElement>('.stage')!
  const host = stage.querySelector<HTMLElement>('.loading')!
  const meter = host.querySelector<HTMLElement>('[role=progressbar]')!
  const fill = meter.querySelector('i')!
  const current = host.querySelector<HTMLElement>('.load-current')!
  const fallback = host.querySelectorAll<HTMLElement>('.psr-fallback span')
  const error = host.querySelector<HTMLElement>('.load-error')!
  const bypass = host.querySelector<HTMLButtonElement>('.load-continue')!
  const gate = stage.querySelector<HTMLElement>('.awakening')!
  const panels = gate.querySelectorAll('.gate')
  const emblems = gate.querySelectorAll('.gate-seal,.gate-seam')
  const later = rail.nextElementSibling as HTMLElement | null
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const options = { signal: events.signal }
  let surface: Surface = null
  let active = true, failed = false, fonts = false, assets = 0, cached = false
  let elapsed = 0, visualTime = 0, displayed = 0, hold = 0, previous = 0, frame = 0, slow = 0
  let doors: gsap.core.Timeline | undefined
  let state: IntroState = 'LOADING'
  function enter(next: IntroState) { state = next; stage.dataset.intro = next }
  function lock(value: boolean) {
    document.documentElement.toggleAttribute('data-intro-lock',value)
    if (later) later.inert = value
  }
  function releaseSurface() {
    cancelAnimationFrame(frame)
    frame = 0
    surface?.destroy()
    surface = null
  }
  function finish() {
    if (!active) return
    active = false
    releaseSurface()
    doors?.kill()
    gsap.set([host,gate], {autoAlpha:0})
    stage.dataset.phase = 'ready'
    enter('HOME_AVATAR')
    lock(false)
  }
  function beginDoors() {
    // Keep the finished bitmap through the fade, with its animation loop stopped.
    stage.dataset.phase = 'awakening'
    const still = preference.matches || rail.dataset.mode === 'static'
    doors = gsap.timeline({onComplete:finish})
      .to(host,{autoAlpha:0,duration:still ? .18 : .48,ease:'power2.out'})
      .call(() => { releaseSurface(); enter('DOORS_CLOSED') })
    if (still) doors.to(gate,{autoAlpha:0,duration:.2},'+=.12')
    else doors.to(emblems,{opacity:0,duration:.65},'+=.12')
      .call(() => enter('DOORS_OPENING'),[], .93)
      .to(panels[0],{xPercent:-102,rotateY:-19,duration:1.48,ease:'power2.inOut'},.93)
      .to(panels[1],{xPercent:102,rotateY:19,duration:1.48,ease:'power2.inOut'},.93)
  }
  function fail() {
    if (!active || failed || doors) return
    failed = true
    releaseSurface()
    error.hidden = false
    meter.removeAttribute('aria-valuenow')
  }
  function update(now: number) {
    frame = 0
    if (!active || failed || document.hidden) return
    const dt = previous ? Math.min(60,now-previous) : 0
    previous = now
    elapsed += dt
    const reduced = preference.matches
    const cap = assets === 1 && fonts ? 100 : 70 + 19 * assets
    if (fonts) visualTime += dt * (reduced ? 4.5 : cached ? 1.45 : 1)
    const target = Math.min(cap,choreographed(visualTime))
    displayed = Math.max(displayed, Math.min(target, displayed + dt * (reduced ? .14 : .036)))
    const pct = Math.floor(displayed)
    if (meter.getAttribute('aria-valuenow') !== String(pct)) {
      meter.setAttribute('aria-valuenow',String(pct))
      current.textContent = pct + '%'
    }
    fill.style.transform = 'scaleX(' + displayed / 100 + ')'
    if (state === 'LOADING' && fonts) enter('PSR_FORMATION')
    if (pct === 100) hold += dt
    const start = performance.now()
    surface?.draw(displayed,elapsed / 1000,hold / 560,reduced)
    if (!surface) fallback.forEach((letter,i) => { letter.style.opacity = String(letterProgress(displayed,i)) })
    if (dt > 28 || performance.now()-start > 10) slow++
    if (slow === 12) surface?.thin()
    if (hold >= (reduced ? 140 : 560)) {
      beginDoors()
    } else frame = requestAnimationFrame(update)
  }
  function schedule() {
    if (!active || failed || doors || document.hidden || frame) return
    previous = 0
    frame = requestAnimationFrame(update)
  }
  function visibility() {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; doors?.pause() }
    else { doors?.resume(); schedule() }
  }
  function portfolio() {
    if (!active) enter(window.scrollY >= rail.offsetTop + rail.offsetHeight - innerHeight ? 'PORTFOLIO' : 'HOME_AVATAR')
  }
  lock(true)
  enter('LOADING')
  stage.dataset.phase = 'loading'
  bypass.addEventListener('click',finish,options)
  document.addEventListener('visibilitychange',visibility,options)
  window.addEventListener('scroll',portfolio,{...options,passive:true})
  const timeout = window.setTimeout(() => { if (!fonts) fail() },12000)
  Promise.all([document.fonts.load('650 180px "Space Grotesk Variable"', 'PSR'),document.fonts.load('400 16px "Inter Variable"'),document.fonts.load('400 14px "IBM Plex Mono"')])
    .then(() => {
      if (!active || failed || events.signal.aborted) return
      fonts = true
      surface = particleSurface(host)
      schedule()
    }).catch(fail)
  schedule()
  return {
    prepare(fraction: number, warm = false) { assets = fraction; cached ||= warm },
    fail, skip: finish,
    replayDoors() {
      doors?.kill()
      releaseSurface()
      active = true
      lock(true)
      gsap.set(host, { autoAlpha: 0 })
      gsap.set(gate, { autoAlpha: 1 })
      gsap.set(panels, { xPercent: 0, rotateY: 0 })
      gsap.set(emblems, { opacity: 1 })
      enter('DOORS_CLOSED')
      beginDoors()
    },
    destroy() {
      active = false
      events.abort()
      clearTimeout(timeout)
      releaseSurface()
      doors?.kill()
      lock(false)
      host.style.removeProperty('background-image')
      host.style.removeProperty('background-size')
      error.hidden = true
      gsap.set([host,gate,...panels,...emblems],{clearProps:'all'})
    }
  }
}
