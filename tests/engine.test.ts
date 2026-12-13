import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { nearestFrame, parseManifest } from '../src/engine/manifest'
import { clamp, presentation, sourceTime, timeline, within } from '../src/engine/timeline'
import { FrameCache, priorities } from '../src/engine/frame-cache'

const raw = JSON.parse(readFileSync(new URL('../public/assets/obsidian/home/manifest.json', import.meta.url), 'utf8'))
const manifest = parseManifest(raw)

describe('frame manifest', () => {
  it('validates the shipped sequence and exact boundary frames', () => {
    expect(nearestFrame(manifest.frames, 0)).toBe(0)
    expect(nearestFrame(manifest.frames, Infinity)).toBe(manifest.finalPortraitIndex)
  })

  it('rejects invalid paths, dimensions and out-of-order timestamps', () => {
    expect(() => parseManifest(null)).toThrow()
    expect(() => parseManifest({ ...raw, finalPortraitIndex: 0 })).toThrow()
    expect(() => parseManifest({ ...raw, dimensions: { ...raw.dimensions, mobile: { width: 0, height: 720 } } })).toThrow()
    const frame = raw.frames[1]
    for (const invalid of [{ ...frame, time: 0 }, { ...frame, desktop: '/path/example.webp' }]) {
      expect(() => parseManifest({ ...raw, frames: [raw.frames[0], invalid, ...raw.frames.slice(2)] })).toThrow()
    }
  })

  it('finds the nearest frame across uneven source intervals and favors earlier ties', () => {
    const frames = [0, 0.125, 0.5, 0.55].map((time) => ({ ...manifest.frames[0], time }))
    expect(nearestFrame(frames, 0.3125)).toBe(1)
    expect(nearestFrame(frames, 0.4)).toBe(2)
    expect(nearestFrame(frames, 0.54)).toBe(3)
  })
})

describe('reversible timeline', () => {
  const mapping = timeline(manifest.milestones)

  it('clamps invalid and out-of-range progress', () => {
    expect(clamp(NaN)).toBe(0)
    expect(clamp(1.8)).toBe(1)
    expect(within(0.55, 0.5, 0.7)).toBeCloseTo(0.25)
    expect(within(0.2, 0.5, 0.7)).toBe(0)
  })

  it('interpolates within each segment independently and holds the final portrait', () => {
    const { arms, orbit, final } = manifest.milestones
    expect(sourceTime(0.17, mapping)).toBe(arms)
    expect(sourceTime(0.26, mapping)).toBeCloseTo((arms + orbit) / 2)
    expect(sourceTime(0.35, mapping)).toBeCloseTo(orbit)
    expect(sourceTime(0.7, mapping)).toBe(final)
    expect(sourceTime(0.84, mapping)).toBe(final)
  })

  it('sequences text entrance, stable hold, fade and overlap', () => {
    expect(presentation(0.64).entrance).toBe(0)
    expect(presentation(0.675).entrance).toBeCloseTo(0.5)
    expect(presentation(0.82)).toEqual({ entrance: 1, opacity: 1, lift: -0, chapter: 0 })
    expect(presentation(0.9).opacity).toBeCloseTo(0.5)
    expect(presentation(0.975).chapter).toBeCloseTo(0.5)
    expect(presentation(1).chapter).toBe(1)
  })
})

describe('bounded decoded preloading', () => {
  const frame = () => ({ image: {} as CanvasImageSource, width: 10, height: 10, close: vi.fn() })

  it('accounts for bytes, touches recently read frames and closes evicted surfaces', () => {
    const cache = new FrameCache(800)
    const a = frame()
    const b = frame()
    const c = frame()
    cache.insert(0, a)
    cache.insert(1, b)
    expect(cache.get(0)).toBe(a)
    cache.insert(2, c)
    expect(cache.bytes).toBe(800)
    expect(cache.has(1)).toBe(false)
    expect(b.close).toHaveBeenCalledOnce()
    cache.clear()
    expect(a.close).toHaveBeenCalledOnce()
    expect(c.close).toHaveBeenCalledOnce()
    expect(cache.bytes).toBe(0)
  })

  it('pins the displayed frame during eviction and rejects an oversized surface', () => {
    const cache = new FrameCache(800)
    cache.insert(0, frame())
    cache.insert(1, frame())
    cache.insert(2, frame(), 0)
    expect(cache.has(0)).toBe(true)
    expect(cache.has(1)).toBe(false)
    const oversized = { ...frame(), width: 100 }
    cache.insert(3, oversized)
    expect(oversized.close).toHaveBeenCalledOnce()
    expect(cache.bytes).toBe(800)
  })

  it('gives the target priority and favors the current direction without invalid indices', () => {
    expect(priorities(5, 1, 10, 3, [0, 5])).toEqual([5, 6, 4, 7, 8, 0])
    expect(priorities(1, -1, 10, 3)).toEqual([1, 0, 2])
  })
})
