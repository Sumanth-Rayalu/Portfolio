import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { chapters, contact, projects } from '../src/config/portfolio'
import { ready, seek, frameTime, withinViewport } from './browser-helpers'

const sizes = [[1920,1080], [1440,900], [1366,768], [768,1024], [390,844]]
for (const [width, height] of sizes) {
  test(`seven chapters at ${width} × ${height}`, async ({ page }) => {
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
    for (const project of projects.slice(3)) {
      const entry = page.locator('details').filter({has: page.locator('summary', {hasText:project.name})})
      const summary = entry.locator('summary')
      await summary.focus()
      await page.keyboard.press('Enter')
      await expect(entry.getByText(project.description[0])).toBeVisible()
      await page.keyboard.press('Space')
      await expect(entry).not.toHaveAttribute('open','')
    }
    for (const href of projects.flatMap(project => [project.repo, project.live]).filter(Boolean)) {
      await expect(page.locator('a[href="' + href + '"]')).toHaveCount(1)
    }
    const edge = page.locator('#arsenal .ex-transition')
    await page.locator('#arsenal').evaluate(el => window.scrollTo(0, scrollY + el.getBoundingClientRect().top - innerHeight * .6))
    const scale = () => edge.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).a)
    await expect.poll(scale).toBeGreaterThan(.35)
    await expect.poll(scale).toBeLessThan(.7)
    await seek(page, .76)
    await expect.poll(scale).toBeLessThan(.01)
    await frameTime(page, 12.95, 13.01)
    if (capture) {
      await page.screenshot({path: dir + '/full-page-cinematic.png',fullPage:true})
      await page.emulateMedia({reducedMotion:'reduce'})
      await expect(page.locator('.rail')).toHaveAttribute('data-mode','static')
      await expect(edge).toHaveCSS('transform','none')
      await page.locator('details').evaluateAll(entries => entries.forEach(entry => { entry.setAttribute('open', '') }))
      await page.evaluate(() => window.scrollTo(0,0))
      await page.screenshot({path: dir + '/full-page.png',fullPage:true})
    }
    expect(errors).toEqual([])
  })
}
