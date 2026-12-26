import { readFileSync } from 'node:fs'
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
      // The page slides in by 4 px, even with reduced motion: a slow machine would measure it on the way.
      await page.evaluate(() => Promise.allSettled(document.getAnimations().map(animation => animation.finished)))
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
  return document.elementFromPoint(x + width / 2, y + height / 2)?.closest('[data-primarch]') !== node
}).map(node => node.getAttribute('aria-label')))

/** The names of the map where a tap on some part of the text reaches another primarch. */
const strayNames = page => page.evaluate(() => [...document.querySelectorAll('.galaxy-node')].flatMap(node =>
  [...node.querySelectorAll('text')].filter(text => {
    text.scrollIntoView({ block: 'center' })
    const { x, y, width, height } = text.getBoundingClientRect()
    return Array.from({ length: 21 }, (_, i) => document.elementFromPoint(x + 1 + (width - 2) * i / 20, y + height / 2))
      .some(hit => (hit?.closest('[data-primarch]') ?? node).dataset.primarch !== node.dataset.primarch)
  }).map(text => text.textContent)))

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
      await open('galaxy')
      expect(await strayNames(page)).toEqual([])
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
  await page.route('**/*.js', route => route.abort())
  await page.reload()
  await expect(page.locator('#root')).toBeEmpty()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(239, 234, 221)')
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
  test('ends every name and sublabel inside its frame, and cuts no name', async ({ page, open }) => {
    for (const mechTab of TABS) {
      await open('mechanicus', null, { mechTab })
      const cut = await page.evaluate(() => {
        const frame = document.querySelector('.mech-diagram').getBoundingClientRect()
        return [...document.querySelectorAll('.mech-node text')].filter(text => {
          const box = text.getBoundingClientRect()
          return box.left < frame.left - 0.5 || box.right > frame.right + 0.5 || box.top < frame.top - 0.5 || box.bottom > frame.bottom + 0.5
        }).map(text => text.textContent)
          .concat([...document.querySelectorAll('.mech-node text[font-weight="600"]')].map(name => name.textContent).filter(name => name.includes('…')))
      })
      expect(cut, mechTab).toEqual([])
    }
  })
})

for (const width of [320, 360, 390, 721, 768, 1024]) {
  test(`no page is wider than a window of ${width}px`, async ({ page, open }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const [view, id] of [
      ['galaxy'], ['primarch', 'horus'], ['lore', 'horus'], ['legion', 'ultramarines'], ['chapter-lore', 'black-templars'],
      ['mechanicus'], ['forge', 'mars'], ['mech-entry', 'standard-template-construct'],
      ['sororitas'], ['order', 'order-martyred-lady'],
    ]) {
      await open(view, id)
      const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(excess, view).toBeLessThanOrEqual(0)
    }
  })
}

test('the galaxy map takes the free height of a tall window', async ({ page, open }) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await open('galaxy')
  const map = await page.locator('.galaxy-stage').boundingBox()
  expect(map.y + map.height).toBeGreaterThan(1440 - 130 - 1)
})

test('no name of the galaxy map runs into the dot of another primarch', async ({ page, open }) => {
  await open('galaxy')
  const hits = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.galaxy-node')]
    const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
    return nodes.flatMap(node => [...node.querySelectorAll('text')].flatMap(text => nodes
      .filter(other => other !== node && meets(text.getBoundingClientRect(), other.querySelector('.galaxy-node-ring').getBoundingClientRect()))
      .map(other => `${text.textContent} / ${other.getAttribute('aria-label')}`)))
  })
  expect(hits).toEqual([])
})

for (const width of [721, 800, 1000]) {
  test(`the name in the header ends inside a window of ${width}px`, async ({ page, open }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const [view, id] of [['mech-entry', 'standard-template-construct'], ['order', 'order-martyred-lady'], ['legion', 'emperors-children']]) {
      await open(view, id)
      const crumb = await page.locator('.chrome-crumb').boundingBox()
      expect(crumb.x + crumb.width, id).toBeLessThanOrEqual(width)
      expect(crumb.width, id).toBeGreaterThan(60)
    }
  })
}

for (const [width, height] of [[390, 844], [900, 800], [961, 700], [961, 900], [1280, 800], [1366, 768], [1920, 900], [1920, 1080]]) {
  test(`the Back button of a record takes a mouse click at ${width}x${height}`, async ({ page, open }) => {
    await page.setViewportSize({ width, height })
    for (const [view, id, back] of [['lore', 'horus', 'primarch'], ['mech-lore', 'standard-template-construct', 'mech-entry'], ['chapter-lore', 'black-templars', 'galaxy']]) {
      await open(view, id)
      await page.locator('.lore-mast-back').click({ timeout: 15_000 })
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('astropath.nav')).view), view).toBe(back)
    }
  })
}

test('the Back button of a flat record header leaves the title free', async ({ page, open }) => {
  for (const width of [961, 1040, 1280]) {
    await page.setViewportSize({ width, height: 700 })
    for (const [view, id] of [['mech-lore', 'standard-template-construct'], ['mech-lore', 'mechanicum'], ['order-lore', 'order-valorous-heart'], ['order-lore', 'order-ebon-chalice']]) {
      await open(view, id)
      const button = await page.locator('.lore-mast-back').boundingBox()
      const right = await page.locator('h1').evaluate(title => {
        const text = document.createRange()
        text.selectNodeContents(title)
        return text.getBoundingClientRect().right
      })
      expect(right, `${id} at ${width}`).toBeLessThanOrEqual(button.x)
    }
  }
})

test('every title fits a phone of 320px', async ({ page, open }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const read = folder => JSON.parse(readFileSync(new URL(`../src/assets/${folder}/index.json`, import.meta.url), 'utf8')).order
  const forges = new Set(read('admech').filter(id => JSON.parse(readFileSync(new URL(`../src/assets/admech/${id}.json`, import.meta.url), 'utf8')).category === 'Forge World'))
  const pages = [
    ...read('primarchs').flatMap(id => [['primarch', id], ['lore', id]]),
    ...read('admech').flatMap(id => forges.has(id) ? [['forge', id], ['forge-lore', id]] : [['mech-entry', id], ['mech-lore', id]]),
    ...read('sororitas').map(id => ['order', id]),
  ]
  await open('galaxy')
  const cut = []
  for (const [view, id] of pages) {
    await page.evaluate(nav => localStorage.setItem('astropath.nav', nav), JSON.stringify({ view, id }))
    await page.reload()
    const right = await page.locator('h1').evaluate(title => {
      const text = document.createRange()
      text.selectNodeContents(title)
      return text.getBoundingClientRect().right
    })
    if (right > 320) cut.push(`${view}/${id}`)
  }
  expect(cut).toEqual([])
})

test('the Theme button leaves the footer link free on a phone', async ({ page, open }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  for (const [view, id] of [['galaxy'], ['mechanicus'], ['sororitas'], ['primarch', 'horus']]) {
    await open(view, id)
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    const link = await page.locator('.app-footer-link').boundingBox()
    const button = await page.locator('.tweaks-toggle').boundingBox()
    const apart = link.x + link.width <= button.x || link.y + link.height <= button.y || link.y >= button.y + button.height
    expect(apart, view).toBe(true)
  }
})

for (const [width, height] of [[320, 568], [360, 780], [390, 844], [430, 932]]) {
  test.describe(`names on a phone of ${width}px`, () => {
    test.use(onTouch(width, height))

    /** What is wrong with the names of the drawing: too small, cut by the window, over one another, or taken by another node. */
    const faults = (page, nodes) => page.evaluate(nodes => {
      const frame = document.querySelector(nodes).ownerSVGElement.getBoundingClientRect()
      const all = [...document.querySelectorAll(nodes)].flatMap(node => [...node.querySelectorAll('text')].map(text => {
        text.scrollIntoView({ block: 'center' })
        const { left, right, top, bottom } = text.getBoundingClientRect()
        const size = parseFloat(getComputedStyle(text).fontSize) * text.getScreenCTM().a
        const hits = Array.from({ length: 9 }, (_, i) => document.elementFromPoint(left + 1 + (right - left - 2) * i / 8, (top + bottom) / 2))
        const taken = hits.some(hit => hit?.closest(nodes) && hit.closest(nodes) !== node)
        return { text: text.textContent, first: text === node.querySelector('text'), size, taken, left, right, top: top + scrollY, bottom: bottom + scrollY }
      }))
      const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom - 1 && a.bottom - 1 > b.top
      return all.flatMap((a, i) => [
        a.size < (a.first ? 9.5 : 8) && `${a.text}: ${a.size.toFixed(1)}px`,
        (a.left < frame.left || a.right > frame.right || a.text.endsWith('…')) && `${a.text}: cut`,
        a.taken && `${a.text}: another node takes the tap`,
        ...all.slice(i + 1).filter(b => meets(a, b)).map(b => `${a.text} over ${b.text}`),
      ].filter(Boolean))
    }, nodes)

    test('the galaxy map', async ({ page, open }) => {
      await open('galaxy')
      expect(await faults(page, '.galaxy-node')).toEqual([])
      await page.getByRole('button', { name: /^The Emperor/ }).tap()
      expect(await place(page)).toEqual({ view: 'primarch', id: 'emperor' })
    })

    test('the Mechanicus diagram', async ({ page, open }) => {
      for (const mechTab of TABS) {
        await open('mechanicus', null, { mechTab })
        expect(await faults(page, '.mech-node'), mechTab).toEqual([])
      }
    })
  })
}
