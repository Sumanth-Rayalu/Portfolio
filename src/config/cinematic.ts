export const cinematicRoot = (light: boolean) => light ? '/assets/aether/home' : '/assets/obsidian/home'

export type CinematicThemeRequest = {
  light: boolean
  ready?: Promise<() => void>
  portraitReady?: Promise<unknown>
}
export const mobileQuery = '(max-width: 820px), (max-aspect-ratio: 5/4), (pointer: coarse) and (max-height: 600px)'
export const reducedQuery = '(prefers-reduced-motion: reduce)'
export const readingPoint = 0.76
