import assert from 'node:assert/strict'
import { after, afterEach, before, describe, it } from 'node:test'
import { startModuleLoader } from './helpers/app.mjs'
import { ids, readArchive, readAsset } from './helpers/archive.mjs'
import { openApp } from './helpers/browser.mjs'

let loader, App, app
before(async () => {
  loader = await startModuleLoader()
  App = (await loader.load('/src/App.tsx')).default
})
afterEach(() => app?.close())
after(() => loader.close())

const NAV = 'astropath.nav'
const MECH_TAB = 'astropath.mechTab'
const at = (view, id = null, more = {}) => ({ [NAV]: JSON.stringify({ view, id }), ...more })

async function open(...args) {
  app = await openApp(App, ...args)
  return app
}

/** The one element of this class (whose text holds `text`, when given). */
function only(className, text = '') {
  const found = app.all(className).filter((el) => el.textContent.includes(text))
  assert.equal(found.length, 1, `.${className} "${text}"`)
  return found[0]
}

const admech = readArchive('admech')
const forge = admech.find((record) => record.category === 'Forge World')
const theology = admech.find((record) => record.category === 'Theology')
const horusLore = readAsset('primarchs/horus/lore.md')

describe('navigation', () => {
  // [where the visitor is, what they click, its text, where it leads]
  const steps = [
    [at('galaxy'), 'galaxy-core-group', '', 'primarch', 'emperor'],
    [at('galaxy'), 'galaxy-node', 'Horus', 'primarch', 'horus'],
    [at('primarch', 'horus'), 'back-btn', '', 'galaxy', null],
    [at('primarch', 'horus'), 'lexicon-links', 'Full Archive Record', 'lore', 'horus'],
    [at('primarch', 'guilliman'), 'lexicon-links', 'His Legion', 'legion', 'ultramarines'],
    [at('lore', 'horus'), 'lore-mast-back', '', 'primarch', 'horus'],
    [at('legion', 'ultramarines'), 'back-btn', '', 'galaxy', null],
    [at('legion', 'ultramarines'), 'primarch-card', '', 'primarch', 'guilliman'],
    [at('mechanicus'), 'mech-node', forge.title.toUpperCase(), 'forge', forge.id],
    [at('mechanicus', null, { [MECH_TAB]: 'Theology' }), 'mech-node', theology.title.toUpperCase(), 'mech-entry', theology.id],
    [at('forge', forge.id), 'back-btn', '', 'mechanicus', null],
    [at('forge', forge.id), 'lexicon-links', '', 'forge-lore', forge.id],
    [at('forge-lore', forge.id), 'lore-mast-back', '', 'forge', forge.id],
    [at('mech-entry', theology.id), 'back-btn', '', 'mechanicus', null],
    [at('mech-entry', theology.id), 'lexicon-links', '', 'mech-lore', theology.id],
    [at('mech-lore', theology.id), 'lore-mast-back', '', 'mech-entry', theology.id],
    [at('order', 'overview'), 'lore-mast-back', '', 'sororitas', null],
    [at('lore', 'horus'), 'chrome-left', '', 'galaxy', null],
  ]
  for (const [storage, target, text, view, id] of steps) {
    it(`${storage[NAV]}: .${target} ${text} opens ${view} ${id ?? ''}`, async () => {
      const app = await open(storage)
      const scrolls = app.scrolls
      await app.click(only(target, text))
      assert.deepEqual(app.nav(), { view, id })
      assert.equal(app.scrolls, scrolls + 1, 'the new page starts at its top')
      assert.doesNotMatch(app.text(), /Not found|Unknown view/)
    })
  }

  it('opens each Sororitas panel under its own id', async () => {
    const app = await open(at('sororitas'))
    const opened = []
    for (let i = 0; i < app.all('sor-panel').length; i++) {
      await app.click(app.all('sor-panel')[i])
      opened.push(app.nav().id)
      await app.click(only('lore-mast-back'))
    }
    assert.deepEqual(opened.sort(), ids(readArchive('sororitas')).sort())
  })

  it('switches archive from the header', async () => {
    const app = await open()
    const header = only('chrome-archives')
    for (const [label, view] of [['Adeptus Mechanicus', 'mechanicus'], ['Adepta Sororitas', 'sororitas'], ['Primarchs', 'galaxy']]) {
      await app.click(header.childNodes.find((button) => button.textContent === label))
      assert.deepEqual(app.nav(), { view, id: null })
    }
  })
})

describe('what the browser remembers', () => {
  it('stores the Mechanicus tab', async () => {
    const app = await open(at('mechanicus'))
    await app.click(only('mech-tab', 'Theology'))
    assert.equal(app.storage[MECH_TAB], 'Theology')
    assert.ok(only('mech-node', theology.title.toUpperCase()))
  })

  it('stores the theme and puts it on the page', async () => {
    const app = await open({ 'astropath.theme': 'archive' })
    const shown = () => app.document.documentElement.getAttribute('data-theme')
    assert.equal(shown(), 'archive')
    await app.click(only('tweaks-toggle'))
    await app.click(only('tweaks-opt', 'Codex'))
    assert.equal(app.storage['astropath.theme'], 'codex')
    assert.equal(shown(), 'codex')
  })
})

describe('focus panels', () => {
  it('describes the primarch under the pointer and opens that one', async () => {
    const app = await open()
    await app.hover(only('galaxy-node', 'Horus'))
    assert.match(only('galaxy-focus-name').textContent, /^Horus/)
    await app.click(only('galaxy-focus-open'))
    assert.deepEqual(app.nav(), { view: 'primarch', id: 'horus' })
  })

  it('describes the forge world under the pointer', async () => {
    const app = await open(at('mechanicus'))
    await app.hover(only('mech-node', forge.title.toUpperCase()))
    assert.ok(only('mech-focus').textContent.includes(`Titan Legion${forge.titanLegion}`))
  })
})

describe('lore records', () => {
  const manifest = (label) => app.all('lore-manifest')[0].childNodes
    .find((field) => field.firstChild.textContent === label).lastChild.textContent

  it('shows the record on file, with its contents list and its counts', async () => {
    const app = await open(at('lore', 'horus'))
    const titles = [...horusLore.matchAll(/^## +(.+?)\r?$/gm)].map((match) => match[1])
    assert.ok(titles.length > 1)
    assert.deepEqual(app.all('lore-toc-name').map((el) => el.textContent), titles)
    assert.deepEqual(app.all('lore-doc-h-txt').map((el) => el.textContent), titles)
    assert.equal(manifest('Sections'), String(titles.length))
    const passages = app.all('lore-doc-section').flatMap((s) => s.childNodes).filter((n) => n.tagName === 'p')
    assert.ok(passages.length > titles.length)
    assert.equal(manifest('Passages'), String(passages.length))
  })

  it('scrolls to the section picked in the contents list', async () => {
    const app = await open(at('lore', 'horus'))
    const link = app.all('lore-toc-list')[0].childNodes[1].firstChild
    const section = app.byId(link.getAttribute('href').slice(1))
    let scrolled = 0
    section.scrollIntoView = () => { scrolled++ }
    app.document.getElementById = app.byId
    await app.click(link)
    assert.equal(scrolled, 1)
    assert.ok(section.textContent.includes(link.lastChild.textContent))
  })

  it('fetches a record once in a session', async () => {
    const app = await open(at('lore', 'rogal-dorn'))
    await app.click(only('lore-mast-back'))
    await app.click(only('lexicon-links', 'Full Archive Record'))
    assert.ok(app.all('lore-doc-section').length > 0)
    assert.equal(app.fetches.length, 1)
  })

  it('says so when the record cannot be fetched', async () => {
    const app = await open(at('lore', 'sanguinius'), () => new Response('', { status: 503 }))
    assert.equal(only('lore-doc-state').textContent, 'Record unavailable.')
    assert.equal(manifest('Sections'), '—')
  })
})
