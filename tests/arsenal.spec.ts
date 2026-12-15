import { expect, test } from '@playwright/test'
import { arsenalDomains } from '../src/config/arsenal-domains'
import { ready, withinViewport } from './browser-helpers'

for (const reduced of [false, true]) {
  test(
    'all eight domains support keyboard selection and Escape, reduced motion ' +
      reduced,
    async ({ page }) => {
      await page.emulateMedia({
        reducedMotion: reduced ? 'reduce' : 'no-preference',
      })
      await page.goto('/')
      await ready(page)
      const arsenal = page.locator('#arsenal')
      await arsenal.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
      const controls = arsenal.getByRole('navigation', { name: 'Technical domains' })
      await expect(controls.locator('button')).toHaveCount(8)
      await expect(arsenal.locator('canvas')).toHaveCount(reduced ? 0 : 1)
      if (!reduced) {
        const capture = process.env.PSR_CAPTURE_BEFORE === '1'
          ? 'arsenal-before-1440x900.png'
          : 'arsenal-after-1440x900.png'
        await page.screenshot({ path: `artifacts/refinement/${capture}` })
      }
      await expect(controls).toBeHidden()
      for (const domain of arsenalDomains) {
        const control = controls.getByRole('button', {
          name: domain.name,
          exact: true,
        })
        await control.focus()
        await expect(arsenal.locator('.glass-caption')).toHaveText(domain.name)
        await page.keyboard.press('Enter')
        const panel = arsenal.getByRole('dialog', { name: domain.name })
        await expect(panel).toBeVisible()
        await expect(panel.getByRole('listitem')).toHaveText([...domain.skills])
        await page.keyboard.press('Escape')
        await expect(control).toBeFocused()
      }
      await withinViewport(page)
    },
  )
}
test('all domains remain accessible when WebGL2 initialization fails', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      name: string,
      ...args: unknown[]
    ) {
      if (name === 'webgl2') return null
      return Reflect.apply(original, this, [name, ...args])
    } as typeof original
  })
  await page.goto('/')
  await ready(page)
  const arsenal = page.locator('#arsenal')
  await arsenal.scrollIntoViewIfNeeded()
  await arsenal.getByRole('navigation', { name: 'Technical domains' })
    .getByRole('button', { name: 'Database Management' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toContainText('MongoDB')
  await page.keyboard.press('Escape')
  await expect(
    arsenal.getByRole('button', { name: 'Database Management' }),
  ).toBeFocused()
})
