import { expect, test } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { capture, expectFullscreen, frameTime, ready, seek, withinViewport } from './browser-helpers'

declare global {
  interface Window {
    obsidianMetrics: { paints: number[]; longTasks: number[]; delays: number[]; readyMs: number }
  }
}

test('production opening, reversible sequence, portrait hold and chapter overlap', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  let release!: () => void
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/home/manifest.json', async (route) => {
    await held
    await route.continue()
  })
  await page.addInitScript(() => {
    const paints: number[] = []
    const longTasks: number[] = []
    const delays: number[] = []
    const metrics = { paints, longTasks, delays, readyMs: 0 }
    Object.assign(window, { obsidianMetrics: metrics })
    if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
      new PerformanceObserver((list) => {
        for (const task of list.getEntries()) longTasks.push(task.duration)
      }).observe({ type: 'longtask', buffered: true })
    }
    let last = 0
    const measure = (now: number) => {
      if (last && now - last > 24) delays.push(now - last)
      last = now
      requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        const element = mutation.target as HTMLElement
        if (mutation.attributeName === 'data-paints') paints.push(Number(element.dataset.paintMs))
        if (mutation.attributeName === 'data-phase' && element.dataset.phase === 'ready' && !metrics.readyMs) {
          metrics.readyMs = performance.now()
        }
      }
    })
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-paints', 'data-phase'] })
  })

  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(page.locator('.load-labels span').first()).toHaveText('0%')
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await capture(page, '01-loading')
  release()
  await expect(page.locator('.stage')).toHaveAttribute('data-phase', 'awakening')
  await expect(page.locator('.loading')).toBeHidden()
  await capture(page, '02-awakening-closed')
  await expect.poll(async () => page.locator('.gate--left').evaluate((gate) => {
    const panel = gate as HTMLElement
    return new DOMMatrixReadOnly(getComputedStyle(gate).transform).m41 / panel.offsetWidth
  })).toBeLessThan(-0.18)
  await capture(page, '03-awakening-opening')

  await ready(page)
  await expect(page.locator('.cinematic-canvas')).toHaveAttribute('data-frame', '0')
  await expectFullscreen(page)
  await capture(page, '04-genesis')
  await page.mouse.move(700, 400)
  await page.mouse.wheel(0, 650)
  await frameTime(page, 1.7, 2.35)
  await capture(page, '05-approach')
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('lenis-scrolling'))).toBe(false)
  await seek(page, 0.43)
  await frameTime(page, 5.38, 5.66)
  await capture(page, '06-recognition')
  await seek(page, 0.56)
  await frameTime(page, 8.7, 9.4)
  await capture(page, '07-frontal')

  await seek(page, 0.76)
  await frameTime(page, 12.95, 13.01)
  const final = await page.locator('.cinematic-canvas').getAttribute('data-frame')
  const reading = page.getByRole('heading', { level: 1 })
  await expect(reading).toBeVisible()
  await expect(page.locator('.identity [data-reveal]').first()).toHaveCSS('opacity', '1')
  await expect(page).toHaveTitle('PSR—ARISE')
  await expect(page.locator('.brand')).toHaveText('PSR—ARISE')
  await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCSS('clip-path', 'inset(50%)')
  await expect(page.locator('.opening')).not.toContainText(/obsidian|identity\s*\/|chapter|scroll to explore|\d+%/i, { useInnerText: true })
  await expect(page.locator('.viewport-frame, .viewfinder, .masthead, .scene-controls, .scene-shade')).toHaveCount(0)
  await capture(page, '08-identity-1440x900')
  const painted = await page.locator('.cinematic-canvas').getAttribute('data-paints')
  await seek(page, 0.84)
  await expect(page.locator('.cinematic-canvas')).toHaveAttribute('data-frame', final!)
  await expect(page.locator('.cinematic-canvas')).toHaveAttribute('data-paints', painted!)
  await seek(page, 0.9)
  await expect.poll(async () => Number(await page.locator('.identity').evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.7)
  await capture(page, '09-identity-fade')
  await seek(page, 0.975)
  await expect.poll(async () => (await page.locator('.chapter').boundingBox())!.y).toBeLessThan(600)
  await capture(page, '10-chapter-overlap')
  await seek(page, 1)
  await expect(page.getByRole('heading', { name: 'Beyond the Code.' })).toBeVisible()
  await expect(page.getByText('Opening cinematic uses AI-generated footage.')).toBeVisible()
  await expect(page.locator('.chapter')).toBeInViewport()
  await capture(page, '11-chapter')

  await seek(page, 0.76)
  await expect(reading).toBeVisible()
  await expect(page.locator('.identity')).toHaveCSS('opacity', '1')
  await seek(page, 0.16)
  await frameTime(page, 1.9, 2.25)
  await page.mouse.wheel(0, -320)
  await frameTime(page, 0.6, 1.1)
  await expect(page.locator('.cinematic-canvas')).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('lenis-scrolling'))).toBe(false)

  await page.setViewportSize({ width: 1180, height: 820 })
  await seek(page, 0.78)
  await frameTime(page, 12.95, 13.01)
  await withinViewport(page)
  await capture(page, '13-desktop-resized')
  expect(errors).toEqual([])

  const metrics = await page.evaluate(() => {
    const resources = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((entry) =>
      entry.name.includes('/home/') && entry.responseEnd < window.obsidianMetrics.readyMs,
    )
    const canvas = document.querySelector<HTMLCanvasElement>('.cinematic-canvas')!
    return {
      ...window.obsidianMetrics,
      initialRequests: resources.length,
      initialTransferBytes: resources.reduce((total, entry) => total + entry.transferSize, 0),
      decodedPeakBytes: Number(canvas.dataset.cacheBytes),
      canvasRequests: Number(canvas.dataset.requests),
      browser: navigator.userAgent,
    }
  })
  await writeFile('artifacts/browser-metrics.json', JSON.stringify(metrics, null, 2))
})

test('mobile uses smaller frames and stacks the identity below the face', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true })
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  try {
    await page.goto(baseURL!)
    await ready(page)
    await expectFullscreen(page)
    await capture(page, '390x844-opening')
    await seek(page, 0.43)
    await frameTime(page, 5.38, 5.66)
    await capture(page, '390x844-orbit')
    await seek(page, 0.56)
    await frameTime(page, 8.7, 9.4)
    await capture(page, '390x844-frontal')
    await seek(page, 0.78)
    await frameTime(page, 12.95, 13.01)
    await expectFullscreen(page)
    const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    const headline = (await page.locator('.identity-headline').boundingBox())!
    expect(heading.y).toBeGreaterThan(844 * 0.55)
    expect(headline.y).toBeGreaterThan(heading.y + heading.height)
    expect(requests.some((url) => url.includes('/mobile/frame_'))).toBe(true)
    expect(requests.some((url) => url.includes('/desktop/frame_'))).toBe(false)
    await capture(page, '390x844-identity')
    await seek(page, 0.975)
    await capture(page, '390x844-transition')
    await page.setViewportSize({ width: 844, height: 390 })
    await ready(page)
    await seek(page, 0.78)
    await frameTime(page, 12.95, 13.01)
    await withinViewport(page)
    await capture(page, '14-mobile-landscape')
    expect(requests.some((url) => url.includes('/desktop/frame_'))).toBe(false)
    await page.setViewportSize({ width: 320, height: 568 })
    await seek(page, 0.78)
    const copy = (await page.locator('.identity-description').boundingBox())!
    expect(copy.y + copy.height).toBeLessThan(568)
    await withinViewport(page)
    await capture(page, '16-mobile-compact')
    await seek(page, 0)
    await frameTime(page, 0, 0)
    const touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 160, y: 450 }] })
    for (const y of [410, 350, 290, 230, 180, 160, 140, 130]) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 160, y }] })
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
    await expect.poll(async () => Number(await page.locator('.cinematic-canvas').getAttribute('data-source-time'))).toBeGreaterThan(0)
    await touch.detach()
  } finally {
    await page.close()
  }
})

test('reduced motion shows a static portrait and makes the copy reachable by keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const frames: string[] = []
  page.on('request', (request) => { if (request.url().includes('/frame_')) frames.push(request.url()) })
  await page.goto('/')
  await expect(page.locator('.rail')).toHaveAttribute('data-mode', 'static')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Skip intro' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(frames).toEqual([])
  await capture(page, '15-reduced-motion')
})

test('skip works during loading and reverse scrolling returns to the previous stage', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const skip = page.getByRole('button', { name: 'Skip intro' })
  await page.keyboard.press('Tab')
  await expect(skip).toBeFocused()
  await expect(skip).toHaveCSS('clip-path', 'none')
  await page.keyboard.press('Enter')
  await ready(page)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await frameTime(page, 12.95, 13.01)
  await seek(page, 1)
  await expect(page.getByRole('button', { name: 'Return to start' })).toBeVisible()
  await page.getByRole('button', { name: 'Return to start' }).click()
  await frameTime(page, 0, 0.04)
  await page.keyboard.press('PageDown')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  await frameTime(page, 1, 3.5)
})

for (const viewport of [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }]) {
  test(`fullscreen composition at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    const prefix = `${viewport.width}x${viewport.height}`
    await page.setViewportSize(viewport)
    await page.goto('/')
    await ready(page)
    await frameTime(page, 0, 0)
    await expectFullscreen(page)
    await capture(page, `${prefix}-opening`)
    await seek(page, 0.43)
    await frameTime(page, 5.38, 5.66)
    await capture(page, `${prefix}-orbit`)
    await seek(page, 0.56)
    await frameTime(page, 8.7, 9.4)
    await capture(page, `${prefix}-frontal`)
    await seek(page, 0.76)
    await frameTime(page, 12.95, 13.01)
    await expectFullscreen(page)
    const name = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    const description = (await page.locator('.identity-description').boundingBox())!
    expect(name.x + name.width).toBeLessThan(viewport.width * 0.36)
    expect(description.x).toBeGreaterThan(viewport.width * 0.64)
    await capture(page, `${prefix}-identity`)
    await seek(page, 0.975)
    await capture(page, `${prefix}-transition`)
  })
}

test('a missing target preserves canvas pixels and a failed manifest provides a static fallback', async ({ page }) => {
  await page.route('**/desktop/frame_*.webp', async (route) => {
    const index = Number(route.request().url().match(/frame_(\d+)/)?.[1])
    if (index > 55 && index < 140) await route.abort('failed')
    else await route.continue()
  })
  await page.goto('/')
  await ready(page)
  await seek(page, 0.2)
  await frameTime(page, 2.55, 2.7)
  await seek(page, 0.40)
  await expect(page.locator('.cinematic-canvas')).toBeVisible()
  const pixel = await page.locator('.cinematic-canvas').evaluate((canvas: HTMLCanvasElement) => {
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
    return data.some((component, index) => index % 4 !== 3 && component > 35)
  })
  expect(pixel).toBe(true)
  await seek(page, 0.78)
  await frameTime(page, 12.95, 13.01)

  await page.route('**/home/manifest.json', (route) => route.abort('failed'))
  await page.reload()
  await expect(page.locator('.rail')).toHaveAttribute('data-mode', 'static')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Continue to portfolio' }).click()
  await ready(page)
  await expect(page.locator('.scene-poster')).toHaveAttribute('src', /final-desktop/)
})

test('unavailable Canvas 2D still exposes the introduction and next chapter', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
      return type === '2d' ? null : Reflect.apply(original, this, [type, options])
    } as typeof original
  })
  await page.goto('/')
  await expect(page.locator('.rail')).toHaveAttribute('data-mode', 'static')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Beyond the Code.' })).toBeVisible()
})

test('cold start and a continuous scroll pass record browser performance', async ({ page }) => {
  await page.goto('/')
  await ready(page)
  const boot = await page.evaluate(() => {
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const images = resources.filter(({ name }) => /\/home\/.*\.webp$/.test(name))
    return {
      readyMs: performance.now(),
      initialImages: images.length,
      initialImageTransferBytes: images.reduce((sum, image) => sum + image.transferSize, 0),
      lastInitialImageMs: Math.max(...images.map((image) => image.responseEnd)),
      browser: navigator.userAgent,
    }
  })
  const run = await page.evaluate(async () => {
    const canvas = document.querySelector<HTMLCanvasElement>('.cinematic-canvas')!
    const rail = document.querySelector<HTMLElement>('.rail')!
    const stage = document.querySelector<HTMLElement>('.stage')!
    const distance = rail.offsetHeight - stage.offsetHeight
    const paintMs: number[] = []
    const intervals: number[] = []
    const longTasks: number[] = []
    const tasks = PerformanceObserver.supportedEntryTypes.includes('longtask') ? new PerformanceObserver((list) => {
      longTasks.push(...list.getEntries().map(({ duration }) => duration))
    }) : undefined
    tasks?.observe({ type: 'longtask' })
    const paints = new MutationObserver(() => paintMs.push(Number(canvas.dataset.paintMs)))
    paints.observe(canvas, { attributes: true, attributeFilter: ['data-paints'] })
    await new Promise<void>((resolve) => {
      let last = 0
      let start = 0
      function ride(now: number) {
        if (!start) start = now
        if (last) intervals.push(now - last)
        last = now
        const elapsed = (now - start) / 4500
        window.scrollTo(0, Math.min(elapsed, 1) * distance * 0.79)
        if (elapsed < 1) requestAnimationFrame(ride)
        else resolve()
      }
      requestAnimationFrame(ride)
    })
    paints.disconnect()
    tasks?.disconnect()
    return {
      paintMs, intervals, longTasks,
      decodedPeakBytes: Number(canvas.dataset.cacheBytes),
      canvasRequests: Number(canvas.dataset.requests),
      imageRequests: performance.getEntriesByType('resource').filter(({ name }) => /\/home\/.*\.webp$/.test(name)).length,
    }
  })
  await frameTime(page, 12.95, 13.01)
  expect(run.paintMs.length).toBeGreaterThan(10)
  expect(run.decodedPeakBytes).toBeLessThanOrEqual(128 * 1024 ** 2)
  await writeFile('artifacts/continuous-scroll-metrics.json', JSON.stringify({ boot, run }, null, 2))
})
