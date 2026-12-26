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

/** The primarchs whose dot is under something else once it is scrolled to the middle of the window. */
const coveredPrimarchs = page => page.evaluate(() => [...document.querySelectorAll('.galaxy-node')].filter(node => {
  const dot = node.querySelector('.galaxy-node-dot')
  dot.scrollIntoView({ block: 'center' })
  const { x, y, width, height } = dot.getBoundingClientRect()
  return !node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
}).map(node => node.getAttribute('aria-label')))

const TOUCH_SCREENS = [[360, 780], [390, 844], [768, 1024], [1024, 768], [1180, 820]]
const LAPTOPS = [[1280, 720], [1366, 768]]
const TABS = ['Forge Worlds', 'Organisation', 'Theology', 'Rank', 'Character', 'Military', 'Technology', 'History']

for (const [width, height] of TOUCH_SCREENS) {
  test.describe(`touch screen of ${width}x${height}`, () => {
    test.use(onTouch(width, height))

    test('nothing lies over a primarch of the galaxy map', async ({ page, open }) => {
      await open('galaxy')
      const dots = page.locator('.galaxy-node-dot')
      await expect(dots).toHaveCount(20)
      expect(await coveredPrimarchs(page)).toEqual([])
      await dots.first().tap()
      expect((await place(page)).view).toBe('primarch')
    })

    test('the first tap on a Mechanicus node opens its record', async ({ page, open }) => {
      await open('mechanicus')
      const nodes = page.locator('.mech-node')
      for (let i = 0; i < await nodes.count(); i++) {
        await open('mechanicus')
        await nodes.nth(i).locator('circle').first().tap()
        expect((await place(page)).view).toBe('forge')
      }
    })

    test('Open Schematic opens the active node', async ({ page, open }) => {
      await open('mechanicus')
      await page.getByRole('button', { name: /Open Schematic/ }).tap({ timeout: 2000 })
      expect((await place(page)).view).toBe('forge')
    })
  })
}

for (const [width, height] of LAPTOPS) {
  test.describe(`laptop of ${width}x${height}`, () => {
    test.use({ viewport: { width, height } })

    test('nothing lies over a primarch or its name', async ({ page, open }) => {
      await open('galaxy')
      expect(await coveredPrimarchs(page)).toEqual([])
      const hidden = await page.evaluate(() => {
        const panel = document.querySelector('.galaxy-focus').getBoundingClientRect()
        return [...document.querySelectorAll('.galaxy-node-label')].filter(label => {
          const box = label.getBoundingClientRect()
          return box.left < panel.right && box.right > panel.left && box.top < panel.bottom && box.bottom > panel.top
        }).map(label => label.textContent)
      })
      expect(hidden).toEqual([])
    })
  })
}

for (const [width, height] of [...LAPTOPS, [1024, 600], [1920, 1080]]) {
  test.describe(`mouse and keyboard at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } })

    test('Open Schematic waits for the mouse and for Tab', async ({ page, open }) => {
      const schematic = page.getByRole('button', { name: /Open Schematic/ })
      await open('mechanicus')
      const nodes = page.locator('.mech-node')
      const count = await nodes.count()
      const top = () => page.evaluate(() => document.querySelector('.mech-diagram').getBoundingClientRect().top + scrollY)
      const before = await top()
      for (let i = 0; i < count; i++) await nodes.nth(i).locator('circle').first().hover({ timeout: 2000 })
      expect(await top(), 'the panel does not move the diagram').toBe(before)
      await schematic.click({ timeout: 2000 })
      expect((await place(page)).view).toBe('forge')

      await open('mechanicus')
      await nodes.last().focus()
      await page.keyboard.press('Tab')
      await expect(schematic).toBeFocused()
    })
  })
}

test('the stored theme is on before the app starts', async ({ page, open }) => {
  await open('galaxy', null, { theme: 'archive' })
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const expected = await background()
  await page.route('**/*.js', route => route.abort())
  await page.reload()
  await expect(page.locator('#root')).toBeEmpty()
  expect(await background()).toBe(expected)
})

test('a short window leaves half its height to the text of a record', async ({ page, open }) => {
  for (const [width, height] of [[1280, 600], [1366, 650], [1366, 768]]) {
    await page.setViewportSize({ width, height })
    for (const [view, id] of [['lore', 'horus'], ['forge-lore', 'mars'], ['mech-lore', 'standard-template-construct'], ['legion-lore', 'ultramarines']]) {
      await open(view, id)
      const text = await page.locator('.lore-article').boundingBox()
      expect(text.height, `${view} at ${width}x${height}`).toBeGreaterThanOrEqual(height / 2)
    }
  }
})

test.describe('Mechanicus diagram', () => {
  test('shows every name and sublabel in full', async ({ page, open }) => {
    for (const mechTab of TABS) {
      await open('mechanicus', null, { mechTab })
      const cut = await page.evaluate(() => {
        const frame = document.querySelector('.mech-diagram').getBoundingClientRect()
        return [...document.querySelectorAll('.mech-node text')].filter(text => {
          const box = text.getBoundingClientRect()
          return box.left < frame.left - 0.5 || box.right > frame.right + 0.5 || box.top < frame.top - 0.5 || box.bottom > frame.bottom + 0.5
        }).map(text => text.textContent)
      })
      expect(cut, mechTab).toEqual([])
    }
  })
})

for (const width of [320, 360, 390, 721, 768, 1024]) {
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
