import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

export const screenshots = 'artifacts/fullscreen'

export async function ready(page: Page) {
  await expect(page.locator('.stage')).toHaveAttribute('data-phase', 'ready')
}

export async function seek(page: Page, progress: number) {
  await page.evaluate((p) => {
    const rail = document.querySelector<HTMLElement>('.rail')!
    const stage = document.querySelector<HTMLElement>('.stage')!
    window.scrollTo(0, Math.ceil(p * (rail.offsetHeight - stage.offsetHeight)))
  }, progress)
  await expect.poll(async () => {
    const actual = Number(await page.locator('.stage').getAttribute('data-progress'))
    return Math.abs(actual - progress)
  }).toBeLessThan(0.004)
}

export async function frameTime(page: Page, start: number, end: number) {
  await expect.poll(async () => {
    const time = Number(await page.locator('.cinematic-canvas').getAttribute('data-source-time') ?? -1)
    return time >= start && time <= end
  }).toBe(true)
}

export async function capture(page: Page, name: string) {
  await mkdir(screenshots, { recursive: true })
  await page.screenshot({ path: `${screenshots}/${name}.png`, scale: 'css' })
}

export async function withinViewport(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
}

export async function expectFullscreen(page: Page) {
  const viewport = page.viewportSize()!
  await expect(page.locator('.cinematic-canvas')).toBeVisible()
  await expect.poll(() => page.locator('.cinematic-canvas').boundingBox()).toEqual({ x: 0, y: 0, ...viewport })
  const canvas = await page.locator('.cinematic-canvas').evaluate((element: HTMLCanvasElement) => ({
    width: element.width, height: element.height,
  }))
  expect(Math.abs(canvas.width / canvas.height - viewport.width / viewport.height)).toBeLessThan(0.005)
  expect(await page.evaluate(() => document.documentElement.clientWidth)).toBe(viewport.width)
  await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'none')
  await withinViewport(page)
}
