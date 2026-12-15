import { expect, test } from '@playwright/test'
import { ready, seek } from './browser-helpers'

test('global fluid cursor renders, idles and survives chapter changes', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    let frames = 0
    const draw = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (mode, first, count) {
      if (this.canvas instanceof HTMLCanvasElement &&
          this.canvas.classList.contains('glow-cursor__canvas') &&
          !this.getParameter(this.FRAMEBUFFER_BINDING)) {
        document.documentElement.dataset.glowFrames = String(++frames)
      }
      return draw.call(this, mode, first, count)
    }
  })
  await page.goto('/')
  const overlay = page.locator('.global-glow-cursor')
  await expect(overlay).toHaveCount(0)
  await ready(page)
  await expect(overlay).toHaveCount(1)
  await expect(overlay).toHaveCSS('pointer-events', 'none')
  expect(await overlay.boundingBox()).toEqual({ x:0,y:0,...page.viewportSize() })
  const canvas = overlay.locator('canvas')
  await expect(canvas).toHaveCSS('mix-blend-mode', 'screen')
  await canvas.evaluate(el => { (el as HTMLElement).dataset.instance = 'original' })
  const frames = () => page.evaluate(() => Number(document.documentElement.dataset.glowFrames ?? 0))
  await page.mouse.move(300, 220)
  const initial = await frames()
  await page.mouse.move(700, 350, {steps: 14})
  await expect.poll(frames).toBeGreaterThan(initial + 3)
  await expect.poll(async () => {
    const previous = await frames()
    await new Promise(resolve => setTimeout(resolve, 150))
    return (await frames()) - previous
  }, {timeout:8000}).toBe(0)
  const idle = await frames()
  await page.locator('main').dispatchEvent('pointerdown', {pointerType:'touch',clientX:700,clientY:350})
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  expect(await frames()).toBe(idle)
  await page.mouse.down()
  await page.mouse.up()
  await expect.poll(frames).toBeGreaterThan(idle)
  await seek(page, 1)
  await expect(page.locator('.laser-flow-canvas')).toHaveCount(1)
  await expect(canvas).toHaveAttribute('data-instance', 'original')
  await page.setViewportSize({width:1366,height:768})
  expect(await overlay.boundingBox()).toEqual({x:0,y:0,width:1366,height:768})
  await page.getByRole('button',{name:'Return to start'}).click()
  await expect(page.locator('.stage')).toHaveAttribute('data-progress','0.0000')
  await expect(canvas).toHaveAttribute('data-instance','original')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(overlay).toHaveCount(0)
  expect(errors).toEqual([])
})

test('touch-only viewport skips GlowCursor initialization', async ({browser,baseURL}) => {
  const page = await browser.newPage({viewport:{width:768,height:1024},isMobile:true,hasTouch:true})
  try {
    await page.goto(baseURL!)
    await ready(page)
    await expect(page.locator('.global-glow-cursor')).toHaveCount(0)
  } finally { await page.close() }
})

test('incomplete framebuffer releases partial allocations', async ({page}) => {
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    const check = proto.checkFramebufferStatus
    const release = proto.deleteTexture
    proto.checkFramebufferStatus = function(target) {
      return this.canvas instanceof HTMLCanvasElement && this.canvas.matches('.glow-cursor__canvas')
        ? this.FRAMEBUFFER_UNSUPPORTED : check.call(this,target)
    }
    proto.deleteTexture = function(texture) {
      if (texture && this.canvas instanceof HTMLCanvasElement && this.canvas.matches('.glow-cursor__canvas')) {
        document.documentElement.dataset.glowReleased = 'true'
      }
      return release.call(this,texture)
    }
  })
  await page.goto('/')
  await ready(page)
  await expect(page.locator('html')).toHaveAttribute('data-glow-released','true')
  await seek(page,.76)
  await expect(page.getByRole('heading',{level:1})).toBeVisible()
})
