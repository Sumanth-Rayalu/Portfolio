import { expect, test } from '@playwright/test'
import { ready, seek, withinViewport } from './browser-helpers'

test('Waterfall enters with Identity and reuses the same renderer on reverse scroll', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  const canvas = page.locator('.laser-flow-canvas')
  await expect(canvas).toHaveCount(0)
  await ready(page)
  await seek(page, .76)
  await expect(canvas).toHaveCount(0)
  await seek(page, .975)
  await expect(canvas).toHaveCount(1)
  await seek(page, 1)
  const section = page.locator('.identity-spread')
  const surface = section.locator('.identity-laser-surface')
  const effect = section.locator('.identity-laser-effect')
  await expect(effect).toHaveAttribute('data-active', 'true')
  await expect(effect).toHaveCSS('pointer-events', 'none')
  await expect(surface).toHaveCSS('border-radius', '14px')
  await expect(surface).toContainText('Beyond the Code.')
  await expect(surface).toContainText('Opening cinematic uses AI-generated footage.')
  await expect(surface.locator('dl > div')).toHaveCount(5)
  await expect(surface.locator('.identity-monogram')).toHaveText('PSR')
  await expect(page.locator('.portrait-niche')).toHaveCount(0)
  await withinViewport(page)
  await canvas.evaluate(el => { (el as HTMLElement).dataset.testInstance = 'original' })
  await page.locator('#connection').evaluate(el => el.scrollIntoView())
  await expect(effect).toHaveAttribute('data-active', 'false')
  await seek(page, 1)
  await expect(effect).toHaveAttribute('data-active', 'true')
  await expect(canvas).toHaveAttribute('data-test-instance', 'original')
  expect(errors).toEqual([])
})

test('reduced motion keeps the complete Identity surface readable', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  await ready(page)
  await page.locator('.identity-laser-surface').evaluate((element) => {
    const top = element.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top, behavior: 'instant' })
  })
  await expect(page.getByRole('heading',{name:'Beyond the Code.'})).toBeInViewport()
  await expect(page.locator('.laser-flow-canvas')).toHaveCount(0)
  await expect(page.locator('.identity-laser-surface .bio-copy')).toBeVisible()
})

test('Identity has a static surface without WebGL2', async ({page}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(this: HTMLCanvasElement, name: string, ...args: unknown[]) {
      return name === 'webgl2' ? null : Reflect.apply(getContext, this, [name, ...args])
    } as typeof getContext
  })
  await page.goto('/')
  await ready(page)
  await seek(page, 1)
  await page.locator('.identity-laser-surface').evaluate((element) => {
    const top = element.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top, behavior: 'instant' })
  })
  await expect(page.getByRole('heading',{name:'Beyond the Code.'})).toBeInViewport()
  await expect(page.locator('.identity-laser-surface')).toHaveCSS('background-color','rgb(11, 11, 13)')
})

test('Identity reveals the laser first, then the full surface across supported viewports', async ({page}) => {
  const viewports = [
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
    { width: 1366, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]
  await page.goto('/')
  await ready(page)
  const section = page.locator('#biography')
  const surface = section.locator('.identity-laser-surface')

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await seek(page, 1)
    if (viewport.width === 1440) {
      await expect(page.locator('.identity-laser-effect')).toHaveAttribute('data-active', 'true')
      await expect(page.locator('.laser-flow-canvas')).toHaveCount(1)
      await page.waitForTimeout(5200)
      const capture = process.env.PSR_CAPTURE_BEFORE === '1'
        ? 'identity-before-1440x900.png'
        : 'identity-after-1440x900.png'
      await page.screenshot({ path: `artifacts/refinement/${capture}` })
    }
    await expect.poll(async () => {
      const box = await surface.boundingBox()
      return box ? Math.abs(box.y - viewport.height * 1.3) : Infinity
    }).toBeLessThan(3)
    await expect(surface).not.toBeInViewport()

    const bounds = await surface.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1)
    const canvasBounds = await page.locator('.laser-flow-canvas').boundingBox()
    expect(canvasBounds).not.toBeNull()
    expect(canvasBounds!.height).toBeGreaterThanOrEqual(viewport.height * 1.3)

    await page.mouse.wheel(0, viewport.height)
    await expect.poll(async () => {
      const box = await surface.boundingBox()
      return box ? Math.abs(box.y - viewport.height * 0.3) : Infinity
    }).toBeLessThan(3)
    await expect(surface).toBeInViewport()
    if (viewport.width === 1440) {
      await page.screenshot({ path: 'artifacts/refinement/identity-second-viewport-1440x900.png' })
    }

    await surface.locator('footer').scrollIntoViewIfNeeded()
    await expect(surface.locator('.bio-copy p').last()).toBeInViewport()
    await expect(surface.locator('footer')).toBeInViewport()
    await withinViewport(page)

    await seek(page, 1)
    await expect.poll(async () => {
      const box = await surface.boundingBox()
      return box ? Math.abs(box.y - viewport.height * 1.3) : Infinity
    }).toBeLessThan(3)
  }
})

test('Identity intro settles once and sustained energy remains visible for five minutes', async ({ page }) => {
  test.setTimeout(390_000)
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      draw.apply(this, args)
      if (!(this.canvas instanceof HTMLCanvasElement) || !this.canvas.matches('.laser-flow-canvas')) return
      if (!document.documentElement.hasAttribute('data-sample-laser')) return
      const program = this.getParameter(this.CURRENT_PROGRAM)
      if (!program) return
      document.documentElement.removeAttribute('data-sample-laser')
      const read = (name: string) => this.getUniform(program, this.getUniformLocation(program, name)!)
      const surface = read('uSurface')
      const resolution = read('uResolution')
      const beamX = read('uBeamX')
      const pixelAt = (x: number, y: number) => {
        const pixel = new Uint8Array(4)
        const px = Math.max(0, Math.min(this.drawingBufferWidth - 1, Math.round(x * this.drawingBufferWidth / resolution[0])))
        const py = Math.max(0, Math.min(this.drawingBufferHeight - 1, Math.round(this.drawingBufferHeight * (1 - y / resolution[1]))))
        this.readPixels(px, py, 1, 1, this.RGBA, this.UNSIGNED_BYTE, pixel)
        return Array.from(pixel)
      }
      this.canvas.dataset.sample = JSON.stringify({
        time: read('uTime'),
        intro: Array.from(read('uIntro')),
        beamX,
        surface,
        run: Array.from(read('uRun')),
        pour: Array.from(read('uPour')),
        pixels: [
          pixelAt(beamX, surface[1] * 0.5),
          pixelAt(beamX, surface[1] - 3),
          pixelAt(beamX + 150, surface[1] - 3),
          pixelAt(surface[2] + 2, surface[1] + 0.9 * (surface[3] - surface[1])),
        ],
      })
    }
  })
  const readyForIdentity = async () => {
    const stage = page.locator('.stage')
    await stage.waitFor()
    if (await stage.getAttribute('data-phase') !== 'ready') {
      await page.locator('.skip').evaluate(element => (element as HTMLButtonElement).click())
    }
    await ready(page)
  }
  await page.goto('/')
  await readyForIdentity()
  await seek(page, 1)
  const canvas = page.locator('.laser-flow-canvas')
  const sample = async () => {
    await page.evaluate(() => document.documentElement.setAttribute('data-sample-laser', ''))
    await expect(page.locator('html')).not.toHaveAttribute('data-sample-laser', '')
    return JSON.parse((await canvas.getAttribute('data-sample'))!) as {
      time: number
      intro: number[]
      beamX: number
      surface: number[]
      run: number[]
      pour: number[]
      pixels: number[][]
    }
  }
  const firstFrame = await sample()
  expect(firstFrame.intro[0]).toBeLessThan(firstFrame.surface[1])
  await page.screenshot({ path: 'artifacts/refinement/identity-intro-start.png' })
  await expect.poll(async () => (await sample()).intro[1]).toBe(1)
  const settled = await sample()
  expect(settled.intro[1]).toBe(1)
  expect(Math.abs(settled.beamX - 1440 * 0.6)).toBeLessThan(2)
  expect(Math.abs(settled.surface[1] - 900 * 1.3)).toBeLessThan(2)
  await page.locator('#biography').screenshot({ path: 'artifacts/refinement/identity-waterfall-start.png' })

  const start = Date.now()
  let previous = settled
  for (const seconds of [60, 120, 180, 240, 300]) {
    if (seconds === 120) {
      await page.locator('#connection').evaluate(element => element.scrollIntoView())
      await expect(page.locator('.identity-laser-effect')).toHaveAttribute('data-active', 'false')
      await page.waitForTimeout(3000)
      await seek(page, 1)
      await expect(page.locator('.identity-laser-effect')).toHaveAttribute('data-active', 'true')
      const resumed = await sample()
      expect(resumed.time - previous.time).toBeGreaterThan(3.5)
      expect(resumed.intro[1]).toBe(1)
      previous = resumed
    }
    await page.waitForTimeout(Math.max(0, start + seconds * 1000 - Date.now()))
    const current = await sample()
    expect(current.time).toBeGreaterThan(previous.time)
    expect(current.intro[1]).toBe(1)
    expect(Math.abs(current.intro[0] - settled.intro[0])).toBeLessThan(0.01)
    expect(current.pixels[0][0]).toBeGreaterThan(80)
    expect(current.pixels[3][0]).toBeGreaterThan(80)
    expect(current.pixels[1][0]).toBeGreaterThan(1)
    expect(current.pixels[2][0]).toBeGreaterThan(1)
    previous = current
    if (seconds === 60) {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(canvas).toHaveCount(0)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect(canvas).toHaveCount(1)
      const remounted = await sample()
      expect(remounted.intro[1]).toBe(1)
      expect(remounted.time).toBeGreaterThan(previous.time)
      previous = remounted
    }
    await page.screenshot({ path: `artifacts/refinement/identity-sustained-${seconds}s.png` })
    if (seconds === 300) {
      await page.locator('#biography').screenshot({ path: 'artifacts/refinement/identity-waterfall-5m.png' })
    }
  }

  await page.reload()
  await readyForIdentity()
  await seek(page, 1)
  const refreshed = await sample()
  expect(refreshed.intro[1]).toBeLessThan(1)
  expect(refreshed.intro[0]).toBeLessThan(refreshed.surface[1])
})
