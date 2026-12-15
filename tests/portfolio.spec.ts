import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { chapters, contact } from '../src/config/portfolio'
import { ready, seek, frameTime, withinViewport } from './browser-helpers'

const sizes = [[1920,1080], [1440,900], [1366,768], [768,1024], [390,844]]
for (const [width, height] of sizes) {
  test(`five chapters at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.setViewportSize({width, height})
    await page.goto('/')
    await ready(page)
    const dir = 'artifacts/portfolio/' + width + 'x' + height
    const capture = width === 1440 || width === 390
    if (capture) await mkdir(dir, { recursive: true })
    await seek(page, .77)
    await frameTime(page, 12.95, 13.01)
    if (capture) await page.screenshot({path: dir + '/01-arrival.png'})
    await seek(page, 1)
    if (capture) await page.screenshot({path: dir + '/02-cover.png'})
    await expect(page.locator('main h2')).toHaveText(Object.values(chapters).map(c => c[2]))
    for (const key of Object.keys(chapters)) {
      const section = page.locator('.' + key + '-spread')
      await section.evaluate(el => el.scrollIntoView({block: 'start'}))
      await withinViewport(page)
      const clipped = await section.locator('h2,h3,summary,p,dd,a,li').evaluateAll(nodes => nodes.filter(n => {
        const box = n.getBoundingClientRect()
        return box.width && (box.left < -1 || box.right > innerWidth + 1 || n.scrollWidth > n.clientWidth + 2 && getComputedStyle(n).display === 'block')
      }).map(n => n.textContent))
      expect(clipped).toEqual([])
      if (capture) await section.screenshot({path: dir + '/' + key + '.png'})
    }
    for (const [label, href] of contact.map(c => [c.label,c.href])) {
      await expect(page.getByRole('link', {name: label})).toHaveAttribute('href',href)
    }
    await expect(page.locator('main .ex-chapter')).toHaveCount(4)
    await expect(page.locator('#creations + #connection .chapter-label span')).toHaveText('05')
    await expect(page.locator('.ex-transition')).toHaveCount(0)
    await seek(page, .76)
    await frameTime(page, 12.95, 13.01)
    if (capture) {
      await page.screenshot({path: dir + '/full-page-cinematic.png',fullPage:true})
      await page.emulateMedia({reducedMotion:'reduce'})
      await expect(page.locator('.rail')).toHaveAttribute('data-mode','static')
      await page.locator('details').evaluateAll(entries => entries.forEach(entry => { entry.setAttribute('open', '') }))
      await page.evaluate(() => window.scrollTo(0,0))
      await page.screenshot({path: dir + '/full-page.png',fullPage:true})
    }
    expect(errors).toEqual([])
  })
}
