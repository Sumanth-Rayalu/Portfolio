import { expect, test, type Page } from '@playwright/test'
import { ready, seek } from './browser-helpers'

const canvas = (page: Page) => page.locator('.cinematic-canvas')
const stage = (page: Page) => page.locator('.stage')
const theme = (page: Page) => page.locator('html').getAttribute('data-theme')
const toggle = (page: Page) => page.locator('#root > .theme-toggle')
const idle = (page: Page) => expect(page.locator('.cinematic-theme-veil')).toHaveCount(0)

async function switchTo(page: Page, name: 'aether' | 'obsidian') {
  await toggle(page).click()
  await expect.poll(() => theme(page)).toBe(name)
  await idle(page)
  await expect(canvas(page)).toHaveAttribute('data-sequence', name)
}

for (const name of ['obsidian', 'aether'] as const) {
  test(`fresh ${name} shows its doors and scrolls the matching frames both ways`, async ({ page }) => {
    await page.addInitScript(value => {
      if (!localStorage.getItem('psr-theme')) localStorage.setItem('psr-theme', value)
    }, name)
    await page.goto('/')
    await expect(stage(page)).toHaveAttribute('data-phase', 'loading')
    await expect(page.locator('html')).toHaveAttribute('data-theme', name)
    await expect.poll(() => stage(page).getAttribute('data-intro'), { intervals: [25] }).toBe('DOORS_CLOSED')
    await page.screenshot({ path: `artifacts/cinematic-themes/${name}-closed.png` })
    await expect.poll(() => stage(page).getAttribute('data-intro'), { intervals: [25] }).toBe('DOORS_OPENING')
    await expect.poll(async () => page.locator('.gate--left').evaluate(el => Math.abs(el.getBoundingClientRect().right - innerWidth / 2))).toBeGreaterThan(35)
    await page.screenshot({ path: `artifacts/cinematic-themes/${name}-opening.png` })
    await ready(page)
    await expect(canvas(page)).toHaveAttribute('data-sequence', name)
    await page.screenshot({ path: `artifacts/cinematic-themes/${name}-arrival.png` })
    await seek(page, .38)
    await expect.poll(async () => Number(await canvas(page).getAttribute('data-frame'))).toBeGreaterThan(35)
    await seek(page, .7)
    await expect.poll(async () => Number(await canvas(page).getAttribute('data-frame'))).toBeGreaterThan(name === 'aether' ? 305 : 100)
    await page.screenshot({ path: 'artifacts/cinematic-themes/' + name + '-portrait.png' })
    const ahead = Number(await canvas(page).getAttribute('data-frame'))
    await seek(page, .13)
    await expect.poll(async () => Number(await canvas(page).getAttribute('data-frame'))).toBeLessThan(ahead)
  })
}

test('one doors-only replay per load, with stable scroll elsewhere', async ({ page }) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await ready(page)
  await seek(page, .38)
  await toggle(page).evaluate((el: HTMLButtonElement) => { el.click(); el.click(); el.click() })
  await expect.poll(() => theme(page)).toBe('aether')
  await expect(stage(page)).toHaveAttribute('data-phase', 'awakening')
  await ready(page)
  await expect(stage(page)).toHaveAttribute('data-progress', '0.0000')
  await seek(page, .38)
  await switchTo(page, 'obsidian')
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready')
  await expect(stage(page)).toHaveAttribute('data-progress', '0.3800')
  await switchTo(page, 'aether')
  for (const section of ['.identity-laser-surface', '#arsenal', '#creations', '#connection']) {
    await page.locator(section).evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
    const before = await page.evaluate(() => scrollY)
    await switchTo(page, await theme(page) === 'aether' ? 'obsidian' : 'aether')
    expect(await page.evaluate(() => scrollY)).toBe(before)
    await expect(stage(page)).toHaveAttribute('data-phase', 'ready')
  }
  await page.getByRole('button', { name: 'Return to start' }).evaluate((el: HTMLButtonElement) => el.click())
  await expect(stage(page)).toHaveAttribute('data-progress', '0.0000')
  await ready(page)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'aether')
  await ready(page)
  await toggle(page).click()
  await expect(stage(page)).toHaveAttribute('data-phase', 'awakening')
  await ready(page)
  expect(errors).toEqual([])
})

test('mobile loads the Aether mobile variant and can skip the intro', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    await page.addInitScript(() => localStorage.setItem('psr-theme', 'aether'))
    const frame = page.waitForResponse(response => response.url().includes('/aether/home/mobile/frame_0001.webp') && response.ok())
    await page.goto(baseURL!)
    await frame
    await page.getByRole('button', { name: 'Skip intro' }).evaluate((el: HTMLButtonElement) => el.click())
    await ready(page)
    await expect(canvas(page)).toHaveAttribute('data-sequence', 'aether')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  } finally { await page.close() }
})
