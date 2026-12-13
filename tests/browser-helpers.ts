import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

export const screenshots = 'artifacts/screenshots'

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
    const time = Number(await page.locator('canvas').getAttribute('data-source-time') ?? -1)
    return time >= start && time <= end
  }).toBe(true)
}

export async function capture(page: Page, name: string) {
  await mkdir(screenshots, { recursive: true })
  await page.screenshot({ path: `${screenshots}/${name}.png` })
}

export async function withinViewport(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
}
