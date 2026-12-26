import { expect, test as base } from '@playwright/test'

// The app keeps the place in the browser storage, so a test opens any page from there.
const test = base.extend({
  open: async ({ page }, use) => {
    // Remote fonts and portraits would make the layout depend on the network.
    await page.route(url => url.hostname !== '127.0.0.1', route => route.abort())
    await use(async (view, id = null, stored = {}) => {
      await page.goto('/')
      await page.evaluate(items => {
        for (const [key, value] of Object.entries(items)) localStorage.setItem(`astropath.${key}`, value)
      }, { nav: JSON.stringify({ view, id }), ...stored })
      await page.reload()
      await page.locator('.app-main > *').waitFor()
    })
  },
})

const place = page => page.evaluate(() => JSON.parse(localStorage.getItem('astropath.nav')))
const onTouch = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true })

const TOUCH_SCREENS = [[360, 780], [390, 844], [768, 1024], [1024, 768], [1180, 820]]

for (const [width, height] of TOUCH_SCREENS) {
  test.describe(`touch screen of ${width}x${height}`, () => {
    test.use(onTouch(width, height))

    test('the first tap on a Mechanicus node opens its record', async ({ page, open }) => {
      await open('mechanicus')
      const nodes = page.locator('.mech-node')
      for (let i = 0; i < await nodes.count(); i++) {
        await open('mechanicus')
        await nodes.nth(i).locator('circle').first().tap()
        expect((await place(page)).view).toBe('forge')
      }
    })
  })
}

for (const width of [721, 768, 1024]) {
  test(`no page is wider than a window of ${width}px`, async ({ page, open }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const [view, id] of [
      ['galaxy'], ['primarch', 'horus'], ['lore', 'horus'], ['legion', 'ultramarines'],
      ['mechanicus'], ['forge', 'mars'], ['mech-entry', 'standard-template-construct'],
      ['sororitas'], ['order', 'order-martyred-lady'],
    ]) {
      await open(view, id)
      const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(excess, view).toBeLessThanOrEqual(0)
    }
  })
}
