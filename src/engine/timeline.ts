import type { Milestones } from './manifest'

export const clamp = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
export const within = (value: number, start: number, end: number) => clamp((value - start) / (end - start))
export const smooth = (value: number) => value * value * (3 - 2 * value)

export function timeline(times: Milestones) {
  return [
    [0, times.opening], [0.06, times.approach], [0.17, times.arms],
    [0.35, times.orbit], [0.43, times.profile], [0.5, times.frontal],
    [0.57, times.portrait], [0.65, times.finalApproach], [0.7, times.final],
  ] as const
}

export function sourceTime(progress: number, points: ReturnType<typeof timeline>) {
  const p = clamp(progress)
  const nextIndex = points.findIndex(([stop]) => stop >= p)
  if (nextIndex === 0) return points[0][1]
  if (nextIndex === -1) return points[points.length - 1][1]
  const [start, first] = points[nextIndex - 1]
  const [end, last] = points[nextIndex]
  return first + within(p, start, end) * (last - first)
}

export function presentation(progress: number) {
  const exit = smooth(within(progress, 0.85, 0.95))
  return {
    entrance: within(progress, 0.65, 0.7),
    opacity: 1 - exit,
    lift: -24 * exit,
    chapter: smooth(within(progress, 0.95, 1)),
  }
}
