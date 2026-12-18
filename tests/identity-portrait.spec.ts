import { expect, test } from '@playwright/test'

test.setTimeout(90000)

async function openIdentity(page: import('@playwright/test').Page) {
  await page.goto('/')
  await expect(page.locator('.stage')).toHaveAttribute('data-phase', 'ready', { timeout: 30000 })
  await page.locator('.identity-laser-surface').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
}

test('portrait reveals repeatedly, restores, and survives leaving Identity', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await openIdentity(page)
  const portrait = page.locator('.identity-portrait')
  const canvas = portrait.locator('canvas')
  await expect(canvas).toHaveCSS('visibility', 'visible')
  await page.waitForTimeout(1800)
  await expect(page.locator('.global-glow-cursor')).toHaveCSS('pointer-events', 'none')
  const box = (await portrait.boundingBox())!
  const monogram = (await page.locator('.identity-monogram').boundingBox())!
  expect(monogram.y).toBeGreaterThanOrEqual(box.y + box.height)
  expect(Math.abs(monogram.x + monogram.width / 2 - box.x - box.width / 2)).toBeLessThan(2)
  await page.screenshot({ path: 'artifacts/identity-portrait/desktop.png' })
  await portrait.screenshot({ path: 'artifacts/identity-portrait/default.png' })
  for (const steps of [16, 2]) {
    await page.mouse.move(box.x + box.width * .5, box.y + box.height * .25, { steps })
    await page.waitForTimeout(450)
    await portrait.screenshot({ path: `artifacts/identity-portrait/reveal-${steps}.png` })
    await page.mouse.move(10, 10, { steps })
    await page.waitForTimeout(1600)
  }
  await portrait.screenshot({ path: 'artifacts/identity-portrait/restored.png' })
  await canvas.evaluate(el => { el.dataset.testInstance = 'original' })
  await page.locator('#connection').evaluate(el => el.scrollIntoView())
  await page.locator('.identity-laser-surface').evaluate(el => el.scrollIntoView({ block: 'start' }))
  await expect(canvas).toHaveAttribute('data-test-instance', 'original')
  await expect(page.locator('.identity-laser-effect')).toHaveAttribute('data-active', 'true')
  expect(errors).toEqual([])
})

test('portrait fits laptop, tablet and mobile, with touch and reduced motion', async ({ page }) => {
  await openIdentity(page)
  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    await page.locator('.identity-portrait').scrollIntoViewIfNeeded()
    const box = (await page.locator('.identity-portrait').boundingBox())!
    const card = (await page.locator('.identity-laser-surface').boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(card.x)
    expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
  }
  await page.screenshot({ path: 'artifacts/identity-portrait/mobile.png', fullPage: false })
  await page.locator('.identity-portrait').dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 180, clientY: 350 })
  await page.locator('.identity-portrait').dispatchEvent('pointerup', { pointerType: 'touch' })
  await expect(page.locator('.identity-portrait')).toHaveCSS('touch-action', 'pan-y')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.identity-portrait canvas')).toHaveCount(0)
  await expect(page.locator('.identity-portrait img')).toBeVisible()
})

test('static portrait remains available without WebGL2', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, name: string, ...args: unknown[]) {
      return name === 'webgl2' ? null : Reflect.apply(original, this, [name, ...args])
    } as typeof original
  })
  await openIdentity(page)
  await expect(page.locator('.identity-portrait canvas')).toHaveCSS('visibility', 'hidden')
  expect(await page.locator('.identity-portrait img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 1122)).toBe(true)
})
