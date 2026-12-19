import { expect, test } from '@playwright/test'

test.setTimeout(180000)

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
  expect(box.width).toBeCloseTo(page.viewportSize()!.height * .5796, 0)
  expect(box.width / box.height).toBeCloseTo(1122 / 1402, 2)
  expect(await page.locator('.identity-monogram').evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeCloseTo(1440 * .08272, 1)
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
  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    await page.locator('.identity-portrait').scrollIntoViewIfNeeded()
    const { box, card, monogram } = await page.evaluate(() => {
      const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().toJSON()
      return {
        box: bounds('.identity-portrait'),
        card: bounds('.identity-laser-surface'),
        monogram: bounds('.identity-monogram'),
      }
    })
    expect(box.x).toBeGreaterThanOrEqual(card.x)
    expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width)
    expect(box.width / box.height).toBeCloseTo(1122 / 1402, 2)
    expect(monogram.y).toBeGreaterThanOrEqual(box.y + box.height)
    expect(Math.abs(monogram.x + monogram.width / 2 - box.x - box.width / 2)).toBeLessThan(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
  }
  await page.locator('.identity-laser-surface').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await page.screenshot({ path: 'artifacts/identity-portrait/mobile.png', fullPage: false })
  await page.locator('.identity-portrait').dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 180, clientY: 350 })
  await page.locator('.identity-portrait').dispatchEvent('pointerup', { pointerType: 'touch' })
  await expect(page.locator('.identity-portrait')).toHaveCSS('touch-action', 'pan-y')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.identity-portrait canvas')).toHaveCount(0)
  await expect(page.locator('.identity-portrait img')).toBeVisible()
})

test('portrait alone suppresses glow, trails and bursts across repeated entry and navigation', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawArrays
    const clear = WebGL2RenderingContext.prototype.clear
    const maximum = (pixels: Uint8Array) => pixels.reduce((max, value) => Math.max(max, value), 0)
    WebGL2RenderingContext.prototype.clear = function (mask) {
      clear.call(this, mask)
      if (!(this.canvas instanceof HTMLCanvasElement) || !this.canvas.matches('.glow-cursor__canvas')) return
      const canvas = this.canvas
      if (this.getParameter(this.FRAMEBUFFER_BINDING)) {
        canvas.dataset.targetClears = String(Number(canvas.dataset.targetClears ?? 0) + 1)
      } else {
        const pixels = new Uint8Array(this.drawingBufferWidth * this.drawingBufferHeight * 4)
        this.readPixels(0, 0, this.drawingBufferWidth, this.drawingBufferHeight, this.RGBA, this.UNSIGNED_BYTE, pixels)
        canvas.dataset.clearMaximum = String(maximum(pixels))
        canvas.dataset.canvasClears = String(Number(canvas.dataset.canvasClears ?? 0) + 1)
      }
    }
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      const result = draw.apply(this, args)
      const canvas = this.canvas
      if (canvas instanceof HTMLCanvasElement && !this.getParameter(this.FRAMEBUFFER_BINDING)) {
        if (canvas.matches('.glow-cursor__canvas, .halftone-reveal-canvas')) {
          canvas.dataset.frames = String(Number(canvas.dataset.frames ?? 0) + 1)
        }
        if (canvas.matches('.glow-cursor__canvas') && document.documentElement.dataset.sampleGlow === 'true') {
          delete document.documentElement.dataset.sampleGlow
          const width = this.drawingBufferWidth, height = this.drawingBufferHeight
          const pixels = new Uint8Array(width * height * 4)
          this.readPixels(0, 0, width, height, this.RGBA, this.UNSIGNED_BYTE, pixels)
          const portrait = document.querySelector('.identity-portrait')!.getBoundingClientRect()
          const view = canvas.getBoundingClientRect()
          const left = Math.max(0, Math.ceil((portrait.left - view.left) / view.width * width))
          const right = Math.min(width, Math.floor((portrait.right - view.left) / view.width * width))
          const bottom = Math.max(0, Math.ceil((1 - (portrait.bottom - view.top) / view.height) * height))
          const top = Math.min(height, Math.floor((1 - (portrait.top - view.top) / view.height) * height))
          let regionMax = 0
          for (let y = bottom; y < top; y++) for (let x = left; x < right; x++) {
            const offset = (y * width + x) * 4
            for (let c = 0; c < 4; c++) regionMax = Math.max(regionMax, pixels[offset + c])
          }
          canvas.dataset.regionMaximum = String(regionMax)
          canvas.dataset.outputMaximum = String(maximum(pixels))
          canvas.dataset.sampleBounds = JSON.stringify([portrait.left, portrait.top, portrait.width, portrait.height])
        }
      }
      return result
    }
  })
  await openIdentity(page)
  const portrait = page.locator('.identity-portrait')
  const glow = page.locator('.global-glow-cursor .glow-cursor')
  const glowCanvas = glow.locator('canvas')
  const revealCanvas = portrait.locator('canvas')
  await expect(revealCanvas).toHaveCSS('visibility', 'visible')
  await glowCanvas.evaluate(el => { el.dataset.instance = 'original' })
  const box = (await portrait.boundingBox())!
  const frames = () => glowCanvas.getAttribute('data-frames').then(value => Number(value ?? 0))
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(box.x - 40, box.y + box.height * .25)
    const cleared = Number(await glowCanvas.getAttribute('data-target-clears') ?? 0)
    await page.mouse.move(box.x + box.width * .5, box.y + box.height * .25, { steps: i === 0 ? 4 : 1 })
    await expect(glow).toHaveAttribute('data-suppressed', 'true')
    await expect(glow).toHaveCSS('opacity', '1')
    await expect(glow).toHaveCSS('clip-path', 'none')
    expect(Number(await glowCanvas.getAttribute('data-target-clears')) - cleared).toBeGreaterThanOrEqual(14)
    await expect(glowCanvas).toHaveAttribute('data-clear-maximum', '0')
    const stopped = await frames()
    const revealFrames = Number(await revealCanvas.getAttribute('data-frames') ?? 0)
    await page.mouse.move(box.x + box.width * .65, box.y + box.height * .35, { steps: 4 })
    await page.mouse.click(box.x + box.width * .65, box.y + box.height * .35)
    await page.waitForTimeout(300)
    expect(await frames()).toBe(stopped)
    expect(Number(await revealCanvas.getAttribute('data-frames') ?? 0)).toBeGreaterThan(revealFrames)
    await portrait.screenshot({ path: 'artifacts/identity-portrait/hover-without-glow.png' })
    await page.mouse.move(box.x - 40, box.y + box.height * .35)
    await expect(glow).toHaveAttribute('data-suppressed', 'false')
    await expect(glow).toHaveCSS('opacity', '1')
    await expect(glow).toHaveCSS('transition-duration', '0s')
    await page.mouse.move(box.x - 140, box.y + box.height * .4, { steps: 4 })
    await expect.poll(frames).toBeGreaterThan(stopped)
    // Sample actual RGBA output while a nearby burst is active: the portrait
    // must remain transparent even though the cursor is rendering outside it.
    await page.mouse.click(box.x - 8, box.y + box.height * .4)
    await glowCanvas.evaluate(el => { delete el.dataset.regionMaximum; document.documentElement.dataset.sampleGlow = 'true' })
    await page.mouse.move(box.x - 7, box.y + box.height * .4 + 4)
    await expect(glowCanvas).toHaveAttribute('data-region-maximum', '0')
    expect(Number(await glowCanvas.getAttribute('data-output-maximum'))).toBeGreaterThan(0)
  }
  await page.mouse.move(box.x + box.width * .5, box.y + box.height * .25)
  await expect(glow).toHaveAttribute('data-suppressed', 'true')
  await page.locator('#connection').evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
  await expect(glow).toHaveAttribute('data-suppressed', 'false')
  await page.locator('.identity-laser-surface').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await expect(glow).toHaveAttribute('data-suppressed', 'true')
  await page.mouse.move(10, 10)
  await expect(glow).toHaveAttribute('data-suppressed', 'false')
  await page.setViewportSize({ width: 1366, height: 768 })
  await portrait.scrollIntoViewIfNeeded()
  const resized = (await portrait.boundingBox())!
  await page.mouse.move(resized.x + resized.width * .5, resized.y + resized.height * .25)
  await expect(glow).toHaveAttribute('data-suppressed', 'true')
  await expect(glowCanvas).toHaveAttribute('data-clear-maximum', '0')
  await page.mouse.move(resized.x - 40, resized.y + resized.height * .25)
  await page.mouse.click(resized.x - 8, resized.y + resized.height * .25)
  await glowCanvas.evaluate(el => { delete el.dataset.regionMaximum; document.documentElement.dataset.sampleGlow = 'true' })
  await page.mouse.move(resized.x - 7, resized.y + resized.height * .25 + 4)
  await expect(glowCanvas).toHaveAttribute('data-region-maximum', '0')
  expect(Number(await glowCanvas.getAttribute('data-output-maximum'))).toBeGreaterThan(0)
  await expect(glowCanvas).toHaveAttribute('data-instance', 'original')
  expect(errors).toEqual([])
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

test('theme switching swaps the decoded portrait without resetting the canvas or scroll', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await openIdentity(page)
  const portrait = page.locator('.identity-portrait')
  const canvas = portrait.locator('canvas')
  const image = portrait.locator('img')
  await expect(canvas).toHaveAttribute('data-ready', 'true')
  await canvas.evaluate(el => { el.dataset.testInstance = 'original' })
  await page.waitForTimeout(1600)
  const box = await portrait.boundingBox()
  for (const light of [true, false, true]) {
    const before = await page.evaluate(() => scrollY)
    await page.getByRole('button', { name: light ? 'Switch to Aether theme' : 'Switch to Obsidian theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', light ? 'aether' : 'obsidian')
    await expect(page.locator('.cinematic-theme-veil')).toHaveCount(0)
    await expect(image).toHaveAttribute('src', light ? '/exhibition/identity-portrait-aether.png' : '/exhibition/identity-portrait.webp')
    await expect(canvas).toHaveAttribute('data-test-instance', 'original')
    await expect(canvas).toHaveAttribute('data-ready', 'true')
    expect(await page.evaluate(() => scrollY)).toBe(before)
    expect(await portrait.boundingBox()).toEqual(box)
    if (!box) throw new Error('Portrait outside viewport')
    await portrait.screenshot({ path: 'artifacts/identity-portrait/' + (light ? 'aether' : 'obsidian') + '-ascii.png' })
    await page.mouse.move(box.x + box.width * .48, box.y + box.height * .16)
    await expect(page.locator('.global-glow-cursor .glow-cursor')).toHaveAttribute('data-suppressed', 'true')
    await page.waitForTimeout(750)
    await portrait.screenshot({ path: 'artifacts/identity-portrait/' + (light ? 'aether' : 'obsidian') + '-photo.png' })
    await page.mouse.move(20, 20)
    await expect(page.locator('.global-glow-cursor .glow-cursor')).toHaveAttribute('data-suppressed', 'false')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await portrait.scrollIntoViewIfNeeded()
  await expect(canvas).toHaveAttribute('data-ready', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  expect(errors).toEqual([])
})
