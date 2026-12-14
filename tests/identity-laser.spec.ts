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
  await expect(surface.locator('.identity-monogram')).toHaveText('psr')
  await expect(page.locator('.portrait-niche')).toHaveCount(0)
  await withinViewport(page)
  await canvas.evaluate(el => { (el as HTMLElement).dataset.testInstance = 'original' })
  await page.locator('#journey').evaluate(el => el.scrollIntoView())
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
  await page.locator('.identity-spread').evaluate(el => el.scrollIntoView())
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
  await expect(page.getByRole('heading',{name:'Beyond the Code.'})).toBeInViewport()
  await expect(page.locator('.identity-laser-surface')).toHaveCSS('background-color','rgb(11, 11, 13)')
})
