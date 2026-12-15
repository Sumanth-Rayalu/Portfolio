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

test('original intro settles once and the full-height spill keeps drawing for two minutes',async({page})=>{
  test.setTimeout(175_000)
  await page.addInitScript(()=>{
    const glType=WebGL2RenderingContext.prototype
    const draw=glType.drawArrays
    glType.drawArrays=function(...args){
      draw.apply(this,args)
      if(!(this.canvas instanceof HTMLCanvasElement)||!this.canvas.matches('.laser-flow-canvas'))return
      const program=this.getParameter(this.CURRENT_PROGRAM)
      if(!program||!window.document.documentElement.hasAttribute('data-sample-laser'))return
      document.documentElement.removeAttribute('data-sample-laser')
      const read=(name:string)=>this.getUniform(program,this.getUniformLocation(program,name)!)
      const rect=read('uSurface'),res=read('uResolution')
      const x=Math.round((rect[2]+2)*this.drawingBufferWidth/res[0])
      const y=Math.round(this.drawingBufferHeight*(1-(rect[1]+.9*(rect[3]-rect[1]))/res[1]))
      const pixel=new Uint8Array(4)
      this.readPixels(x,y,1,1,this.RGBA,this.UNSIGNED_BYTE,pixel)
      this.canvas.dataset.sample=JSON.stringify([read('uTime'),read('uIntro')[1],pixel[0],read('uBeamX'),rect[1]])
    }
  })
  await page.goto('/')
  await ready(page)
  await seek(page,1)
  const sample=async()=>{
    await page.evaluate(()=>document.documentElement.setAttribute('data-sample-laser',''))
    await expect(page.locator('html')).not.toHaveAttribute('data-sample-laser','')
    return JSON.parse((await page.locator('.laser-flow-canvas').getAttribute('data-sample'))!) as number[]
  }
  const start=Date.now()
  let previous=0
  for(const seconds of [30,60,120]){
    await page.waitForTimeout(Math.max(0,start+seconds*1000-Date.now()))
    const [time,bloom,red]=await sample()
    expect(time).toBeGreaterThan(previous)
    expect(bloom).toBe(1)
    expect(red).toBeGreaterThan(80)
    previous=time
    await page.screenshot({path:'artifacts/refinement/identity-'+seconds+'.png'})
  }
  await page.locator('#biography').screenshot({path:'artifacts/refinement/full-waterfall.png'})
  await page.locator('#journey').evaluate(el=>el.scrollIntoView())
  await seek(page,1)
  const [time,bloom,red,beam,surfaceY]=await sample()
  expect(time).toBeGreaterThanOrEqual(previous)
  expect(bloom).toBe(1)
  expect(red).toBeGreaterThan(80)
  expect(Math.abs(beam - 1440 * .60)).toBeLessThan(2)
  expect(Math.abs(surfaceY - 900 * 1.3)).toBeLessThan(2)
})
