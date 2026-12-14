import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { ready } from './browser-helpers'

for (const [width,height] of [[1920,1080],[1440,900],[1366,768],[768,1024],[390,844]]) {
  test(`loader at ${width} × ${height}`, async ({browser,baseURL}) => {
    const size = {width,height}
    const capture = width === 1440 || width === 390
    const path = 'artifacts/loader/' + width + 'x' + height
    if (capture) await mkdir(path,{recursive:true})
    const page = await browser.newPage({viewport:size,recordVideo:capture ? {dir:path,size} : undefined})
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      const samples: number[] = [0]
      const states: string[] = []
      const timing: Record<string,number> = {}
      const intervals: number[] = []
      let last = 0
      Object.assign(window,{samples,states,intervals,timing})
      new MutationObserver(records => {
        for (const record of records) {
          const target = record.target as HTMLElement
          if (record.attributeName === 'aria-valuenow') samples.push(Number(target.getAttribute('aria-valuenow')))
          if (record.attributeName === 'data-intro') {
            const state = target.dataset.intro!
            states.push(state)
            timing[state] ??= performance.now()
          }
        }
      }).observe(document,{subtree:true,attributes:true,attributeFilter:['aria-valuenow','data-intro']})
      function tick(now: number) {
        if (last && document.documentElement.hasAttribute('data-intro-lock')) intervals.push(now-last)
        last = now
        if (!states.includes('HOME_AVATAR')) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    try {
      await page.goto(baseURL!,{waitUntil:'domcontentloaded'})
      const loader = page.locator('.loading')
      const stage = page.locator('.stage')
      const value = () => loader.locator('[role=progressbar]').evaluate(el => Number(el.getAttribute('aria-valuenow')))
      await expect(loader).toHaveCSS('height',height+'px')
      await expect(page.locator('.loading canvas')).toHaveCount(1)
      await page.mouse.wheel(0,900)
      expect(await page.evaluate(() => scrollY)).toBe(0)
      if (capture) for (const [pct,name] of [[7,'scatter'],[16,'partial-p'],[25,'25-percent'],[33,'formed-p'],[50,'50-percent'],[66,'formed-ps'],[75,'75-percent'],[90,'formed-psr'],[100,'metallic']] as const) {
        await expect.poll(value,{intervals:[10]}).toBeGreaterThanOrEqual(pct)
        await page.screenshot({path:path+'/'+name+'.png'})
      }
      await expect.poll(() => page.evaluate(() => (window as unknown as {states:string[]}).states.includes('DOORS_CLOSED'))).toBe(true)
      await expect(loader).toBeHidden()
      if (capture && await stage.getAttribute('data-intro') === 'DOORS_CLOSED') {
        await page.screenshot({path:path+'/closed-doors.png'})
      }
      await ready(page)
      if (capture) await page.screenshot({path:path+'/home.png'})
      await expect(page.locator('.loading canvas')).toHaveCount(0)
      await expect(page.locator('html')).not.toHaveAttribute('data-intro-lock')
      const metrics = await page.evaluate(() => {
        const {samples,states,intervals,timing} = window as unknown as {samples:number[];states:string[];intervals:number[];timing:Record<string,number>}
        return {samples,states,timing,p95:intervals.sort((a,b)=>a-b)[Math.floor(intervals.length*.95)]}
      })
      expect(metrics.samples.at(-1)).toBe(100)
      expect(metrics.samples.every((n,i,a)=>!i || n>=a[i-1])).toBe(true)
      expect(metrics.states.filter(state=>state==='DOORS_OPENING')).toHaveLength(1)
      expect(metrics.states.indexOf('DOORS_CLOSED')).toBeLessThan(metrics.states.indexOf('DOORS_OPENING'))
      expect(errors).toEqual([])
      console.log(width,height,JSON.stringify(metrics.timing),'frame p95',metrics.p95)
    } finally { await page.close() }
  })
}

test('held asset caps progress and failure offers a usable fallback',async ({page}) => {
  let release!: () => void
  const hold = new Promise<void>(resolve => { release = resolve })
  await page.route('**/home/manifest.json',async route => {await hold; await route.abort()})
  await page.goto('/')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','74')
  release()
  await expect(page.getByRole('button',{name:'Retry'})).toBeVisible()
  await page.getByRole('button',{name:'Continue to portfolio'}).click()
  await ready(page)
  await expect(page.locator('.rail')).toHaveAttribute('data-mode','static')
  await expect(page.locator('html')).not.toHaveAttribute('data-intro-lock')
})

test('reduced motion completes with the static portrait',async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  await expect(page.getByRole('progressbar')).toBeVisible()
  await ready(page)
  await expect(page.locator('.rail')).toHaveAttribute('data-mode','static')
})

test('orientation changes and a browser reload retain a single loader', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await expect(page.locator('.loading canvas')).toHaveCount(1)
  await page.setViewportSize({width:844,height:390})
  await expect(page.locator('.loading canvas')).toHaveCSS('width','844px')
  await expect(page.locator('.loading canvas')).toHaveCSS('height','390px')
  await ready(page)
  await page.reload()
  await expect(page.locator('.loading canvas')).toHaveCount(1)
  await ready(page)
  await expect(page.locator('.loading canvas')).toHaveCount(0)
})
