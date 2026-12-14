import { expect, test } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { capture, ready, seek } from './browser-helpers'
import { nearestFrame, parseManifest } from '../src/engine/manifest'
import { sourceTime, timeline } from '../src/engine/timeline'

const ruler = [
  { progress: 0.2, time: 2.61, name: 'arms' },
  { progress: 0.415, time: 5.30, name: 'orbit' },
  { progress: 0.528, time: 8.40, name: 'frontal' },
  { progress: 0.608, time: 10.65, name: 'portrait' },
  { progress: 0.77, time: 12.958333, name: 'hold' },
  { progress: 0.415, time: 5.30, name: 'reverse' },
]

test('full and adaptive footage use the same scroll position and preserve nearby source frames', async ({ browser, baseURL }) => {
  const results = []
  for (const sequence of ['adaptive', 'full']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const points = []
    try {
      await page.goto(`${baseURL}/?sequence=${sequence}`)
      await ready(page)
      const canvas = page.locator('.cinematic-canvas')
      for (const point of ruler) {
        await seek(page, point.progress)
        await expect.poll(async () => Math.abs(Number(await canvas.getAttribute('data-source-time')) - point.time)).toBeLessThan(0.08)
        await capture(page, `comparison-${sequence}-${point.name}`)
        points.push({ name: point.name, requestedProgress: point.progress, sourceTime: Number(await canvas.getAttribute('data-source-time')) })
      }
    } finally {
      await page.close()
    }
    results.push({ sequence, points })
  }
  for (const [index, point] of results[0].points.entries()) {
    expect(Math.abs(point.sourceTime - results[1].points[index].sourceTime)).toBeLessThan(0.06)
  }
  const adaptive = parseManifest(JSON.parse(await readFile('public/assets/obsidian/home/manifest.json', 'utf8')))
  const full = parseManifest(JSON.parse(await readFile('artifacts/comparison/manifest.json', 'utf8')))
  const mapping = timeline(adaptive.milestones)
  const differences = Array.from({ length: 701 }, (_, index) => {
    const time = sourceTime(index / 1_000, mapping)
    return Math.abs(adaptive.frames[nearestFrame(adaptive.frames, time)].time - full.frames[nearestFrame(full.frames, time)].time)
  })
  const sweep = { samples: differences.length, matched: differences.filter((value) => value === 0).length, maxDeltaSeconds: Math.max(...differences) }
  expect(sweep.maxDeltaSeconds).toBeLessThan(0.042)
  await writeFile('artifacts/sequence-comparison.json', JSON.stringify({ sweep, results }, null, 2))
})
