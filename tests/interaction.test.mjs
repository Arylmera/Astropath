// @vitest-environment jsdom
import assert from 'node:assert/strict'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, beforeEach, describe, it, vi } from 'vitest'
import App from '@/App'
import { ids, readArchive, readAsset } from './helpers/archive.mjs'

const NAV = 'astropath.nav'
const MECH_TAB = 'astropath.mechTab'
const fetch = vi.fn()

// jsdom has no matchMedia.
const stubMedia = (matching) => vi.stubGlobal('matchMedia', (query) => ({
  matches: query === matching, addEventListener() {}, removeEventListener() {},
}))

beforeEach(() => {
  localStorage.clear()
  fetch.mockReset().mockImplementation(async (url) => new Response(readAsset(url.replace('/src/assets/', ''))))
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('scrollTo', vi.fn())
  stubMedia(null)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** Opens the app for a visitor who left it at this view. */
function open(view = 'galaxy', id = null, more = {}) {
  const storage = { [NAV]: JSON.stringify({ view, id }), ...more }
  for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value)
  render(createElement(App))
}

const nav = () => JSON.parse(localStorage.getItem(NAV))
const button = (name) => screen.getByRole('button', { name })
const title = () => screen.getByRole('heading', { level: 1 }).textContent
const lines = (selector) => [...document.querySelectorAll(selector)].map((el) => el.textContent)

const admech = readArchive('admech')
const forge = admech.find((record) => record.category === 'Forge World')
const theology = admech.find((record) => record.category === 'Theology')
const order = readArchive('sororitas').find((record) => record.category === 'order-militant')

describe('browser storage', () => {
  it('works without it when the browser blocks it', () => {
    const blocked = () => { throw new DOMException('The operation is insecure.', 'SecurityError') }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    render(createElement(App))
    fireEvent.click(button(/^Horus/))
    assert.equal(title(), 'Horus Lupercal')
  })

  it('falls back to the Void theme when the stored one does not exist', () => {
    open('galaxy', null, { 'astropath.theme': 'no-such-theme' })
    assert.equal(document.documentElement.dataset.theme, 'void')
  })
})

describe('theme panel', () => {
  const panel = () => screen.queryByRole('menu')

  it('closes on Escape and gives the focus back to its button', () => {
    open()
    fireEvent.click(button('Tweaks menu'))
    assert.ok(panel())
    screen.getByRole('menuitemradio', { name: /^Codex/ }).focus()
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    assert.ok(panel() === null)
    assert.ok(document.activeElement === button('Tweaks menu'))
  })

  it('closes on a press outside it, not on one inside it', () => {
    open()
    fireEvent.click(button('Tweaks menu'))
    fireEvent.pointerDown(screen.getByRole('menuitemradio', { name: /^Codex/ }))
    assert.ok(panel())
    fireEvent.pointerDown(document.body)
    assert.ok(panel() === null)
  })
})

describe('navigation', () => {
  it('puts the focus on the new page, and leaves it alone at the start', () => {
    open()
    assert.ok(document.activeElement === document.body)
    const node = button(/^Horus/)
    node.focus()
    fireEvent.keyDown(node, { key: 'Enter' })
    assert.equal(title(), 'Horus Lupercal')
    assert.ok(document.activeElement === screen.getByRole('main'))
  })


  // [where the visitor is, what they click, where it leads]
  const steps = [
    [['galaxy'], 'The Emperor of Mankind', 'primarch', 'emperor'],
    [['galaxy'], /^Horus/, 'primarch', 'horus'],
    [['primarch', 'horus'], '← Galaxy Map', 'galaxy', null],
    [['primarch', 'horus'], /^Full Archive Record/, 'lore', 'horus'],
    [['primarch', 'guilliman'], /^His Legion/, 'legion', 'ultramarines'],
    [['lore', 'horus'], '← Back to lexicon', 'primarch', 'horus'],
    [['lore', 'horus'], '← Return to Horus Lupercal lexicon', 'primarch', 'horus'],
    [['legion', 'ultramarines'], '← Galaxy Map', 'galaxy', null],
    [['legion', 'ultramarines'], /^Roboute Guilliman/, 'primarch', 'guilliman'],
    [['galaxy'], /^Black Templars/, 'chapter-lore', 'black-templars'],
    [['chapter-lore', 'black-templars'], /^← Back/, 'galaxy', null],
    [['chapter-lore', 'black-templars'], '← Return to the galaxy map', 'galaxy', null],
    [['mechanicus'], new RegExp(`^${forge.title}`, 'i'), 'forge', forge.id],
    [['mechanicus', null, { [MECH_TAB]: 'Theology' }], new RegExp(`^${theology.title}`, 'i'), 'mech-entry', theology.id],
    [['forge', forge.id], '← Forge Worlds', 'mechanicus', null],
    [['forge', forge.id], /^Full Archive Record/, 'forge-lore', forge.id],
    [['forge-lore', forge.id], /^← (?!Return)/, 'forge', forge.id],
    [['mech-entry', theology.id], /^← (?!Return)/, 'mechanicus', null],
    [['mech-entry', theology.id], /^Full Archive Record/, 'mech-lore', theology.id],
    [['mech-lore', theology.id], /^← (?!Return)/, 'mech-entry', theology.id],
    [['order', 'overview'], '← Back to archive', 'sororitas', null],
    [['order', order.id], '← Orders Militant', 'sororitas', null],
    [['order', order.id], /^Full Archive Record/, 'order-lore', order.id],
    [['legion', 'ultramarines'], /^Full Archive Record/, 'legion-lore', 'ultramarines'],
    [['legion-lore', 'ultramarines'], /^← (?!Return)/, 'legion', 'ultramarines'],
    [['order-lore', order.id], /^← (?!Return)/, 'order', order.id],
    [['lore', 'horus'], 'Astropath home', 'galaxy', null],
    [['galaxy'], 'Adeptus Mechanicus', 'mechanicus', null],
    [['galaxy'], 'Adepta Sororitas', 'sororitas', null],
    [['mechanicus'], 'Primarchs', 'galaxy', null],
  ]
  it.each(steps)('from %j, %s opens %s %s', (from, name, view, id) => {
    open(...from)
    const before = title()
    scrollTo.mockClear()
    fireEvent.click(button(name))
    assert.deepEqual(nav(), { view, id })
    assert.deepEqual(scrollTo.mock.calls, [[0, 0]])
    assert.equal(screen.queryByText(/Not found/), null)
    if (!id || !from[1]) assert.notEqual(title(), before)
  })

  const targets = [
    [['galaxy'], 'The Emperor of Mankind', 'emperor'],
    [['galaxy'], /^Horus/, 'horus'],
    [['mechanicus'], new RegExp(`^${forge.title}`, 'i'), forge.id],
    [['sororitas'], new RegExp(order.title), order.id],
    [['primarch', 'horus'], /^Full Archive Record/, 'horus'],
    [['legion', 'ultramarines'], /^Roboute Guilliman/, 'guilliman'],
    [['lore', 'horus'], 'Astropath home', null],
  ]
  it.each(targets)('from %j, the keyboard reaches %s and opens it', (from, name, id) => {
    for (const key of ['Enter', ' ']) {
      open(...from)
      const target = button(name)
      target.focus()
      assert.ok(document.activeElement === target) // `equal` would print both nodes, for minutes
      fireEvent.keyDown(target, { key })
      assert.equal(nav().id, id)
      assert.notEqual(nav().view, from[0])
      cleanup()
    }
  })

  it('opens each Sororitas panel under its own id', () => {
    open('sororitas')
    const panels = () => document.querySelectorAll('.sor-panel')
    const opened = []
    for (let i = 0; i < panels().length; i++) {
      fireEvent.click(panels()[i])
      opened.push(nav().id)
      fireEvent.click(button('Adepta Sororitas'))
    }
    assert.deepEqual(opened.sort(), ids(readArchive('sororitas')).sort())
  })
})

describe('what the browser remembers', () => {
  it('stores the Mechanicus tab', () => {
    open('mechanicus')
    fireEvent.click(button('Theology'))
    assert.equal(localStorage.getItem(MECH_TAB), 'Theology')
    assert.ok(button(new RegExp(`^${theology.title}`, 'i')))
  })

  it('stores the theme and puts it on the page', () => {
    open('galaxy', null, { 'astropath.theme': 'archive' })
    assert.equal(document.documentElement.dataset.theme, 'archive')
    fireEvent.click(button('Tweaks menu'))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /^Codex/ }))
    assert.equal(document.documentElement.dataset.theme, 'codex')
    assert.equal(localStorage.getItem('astropath.theme'), 'codex')
  })
})

describe('focus panels', () => {
  it('describes the primarch under the pointer and opens that one', () => {
    open()
    fireEvent.mouseEnter(button(/^Horus/))
    assert.ok(screen.getByRole('heading', { level: 2, name: /^Horus/ }))
    fireEvent.mouseLeave(button(/^Horus/))
    fireEvent.click(button('Open Lexicon →'))
    assert.deepEqual(nav(), { view: 'primarch', id: 'horus' })
  })

  it('describes the forge world under the pointer', () => {
    open('mechanicus')
    fireEvent.mouseEnter(button(new RegExp(`^${forge.title}`, 'i')))
    assert.equal(screen.getByText('Titan Legion').nextSibling.textContent, forge.titanLegion)
  })
})

describe('remote portraits', () => {
  const portrait = (selector) => document.querySelector(`${selector} img`)

  it('shows the cog when the image of a Mechanicus record cannot be loaded', () => {
    open('forge', forge.id)
    assert.equal(portrait('.lexicon-portrait').getAttribute('src'), forge.image)
    const without = document.querySelectorAll('.lexicon-portrait svg').length
    fireEvent.error(portrait('.lexicon-portrait'))
    assert.ok(portrait('.lexicon-portrait') === null)
    assert.ok(document.querySelectorAll('.lexicon-portrait svg').length > without)
  })

  it('shows the primarch when the image of a legion cannot be loaded', () => {
    const legion = readArchive('space-marines').find((record) => record.image && record.primarchId)
    open('legion', legion.id)
    assert.equal(portrait('.legion-portrait-bg').getAttribute('src'), legion.image)
    fireEvent.error(portrait('.legion-portrait-bg'))
    assert.equal(portrait('.legion-portrait-bg').getAttribute('src'), portrait('.primarch-card').getAttribute('src'))
  })
})

describe('lore records', () => {
  const manifest = (label) => screen.getByText(label, { selector: 'dt' }).nextSibling.textContent
  const loaded = () => screen.findAllByRole('heading', { level: 3 })

  it('shows the record on file, with its contents list and its counts', async () => {
    open('lore', 'horus')
    await loaded()
    const titles = [...readAsset('primarchs/horus/lore.md').matchAll(/^## +(.+?)\r?$/gm)].map((match) => match[1])
    assert.ok(titles.length > 1)
    assert.deepEqual(lines('.lore-toc-name'), titles)
    assert.deepEqual(lines('.lore-doc-h-txt'), titles)
    assert.equal(manifest('Sections'), String(titles.length))
    assert.equal(manifest('Passages'), String(lines('.lore-doc p, .lore-doc ul').length))
  })

  it('leads each line of the contents list to its own section, also when a title comes twice', async () => {
    open('lore', 'angron')
    await loaded()
    const titles = lines('.lore-toc-name')
    assert.ok(new Set(titles).size < titles.length)
    const targets = [...document.querySelectorAll('.lore-toc-list a')].map((link) => document.getElementById(link.getAttribute('href').slice(1)))
    assert.equal(new Set(targets).size, titles.length)
    assert.deepEqual(targets.map((section) => section.querySelector('.lore-doc-h-txt').textContent), titles)
  })

  it.each([[true, 0], [false, -1]])('has a tab stop on the text when it has its own scroll bar (wide screen: %s)', async (wide, tabIndex) => {
    stubMedia(wide && '(min-width: 961px)')
    open('lore', 'horus')
    await loaded()
    assert.equal(screen.getByRole('article', { name: /^Horus/ }).tabIndex, tabIndex)
  })

  it.each([[false, 'smooth'], [true, 'auto']])('scrolls to the section picked in the contents list (less motion: %s)', async (matches, behavior) => {
    stubMedia(matches && '(prefers-reduced-motion: reduce)')
    open('lore', 'horus')
    const heading = (await loaded())[1]
    const scrolled = []
    Element.prototype.scrollIntoView = function (options) { scrolled.push([this, options.behavior]) }
    fireEvent.click(within(document.querySelector('.lore-toc')).getAllByRole('link')[1])
    assert.deepEqual(scrolled, [[heading.closest('section'), behavior]])
  })

  it('fetches a record once in a session', async () => {
    open('lore', 'rogal-dorn')
    await loaded()
    fireEvent.click(button('← Back to lexicon'))
    fireEvent.click(button(/^Full Archive Record/))
    await loaded()
    assert.equal(fetch.mock.calls.length, 1)
  })

  it('says so when the record cannot be fetched', async () => {
    fetch.mockResolvedValue(new Response('', { status: 503 }))
    open('lore', 'sanguinius')
    await waitFor(() => assert.ok(screen.getByText('Record unavailable.')))
    assert.equal(manifest('Sections'), '—')
  })

  it('fetches a failed record again on request', async () => {
    fetch.mockResolvedValueOnce(new Response('', { status: 503 }))
    open('lore', 'vulkan')
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    assert.ok(screen.getByText('Retrieving archive record…'))
    await loaded()
    assert.equal(screen.queryByText('Record unavailable.'), null)
    assert.equal(fetch.mock.calls.length, 2)
  })

  it('fetches a failed record again when the visitor comes back to it', async () => {
    fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    open('lore', 'corax')
    await screen.findByText('Record unavailable.')
    fireEvent.click(button('← Back to lexicon'))
    fireEvent.click(button(/^Full Archive Record/))
    await loaded()
    assert.equal(fetch.mock.calls.length, 2)
  })
})
