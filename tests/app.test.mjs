import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { renderApp, renderNav, startModuleLoader, textOf } from './helpers/app.mjs'
import { readArchive } from './helpers/archive.mjs'

let loader, App
before(async () => {
  loader = await startModuleLoader()
  App = (await loader.load('/src/App.tsx')).default
})
after(() => loader.close())

const heading = (html) => textOf(html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1] ?? '')
const crumb = (html) => textOf(html.match(/<span class="chrome-crumb">(.*?)<\/span>/)?.[1] ?? '')
const activeArchive = (html) => {
  const nav = html.match(/<nav class="chrome-nav.*?<\/nav>/s)[0]
  return [...nav.matchAll(/<button class="active">(.*?)<\/button>/g)].map((m) => m[1])
}
const chips = (html) =>
  Object.fromEntries(
    [...html.matchAll(/<span class="chip-label">(.*?)<\/span><span class="chip-value">(.*?)<\/span>/g)]
      .map((m) => [textOf(m[1]), textOf(m[2])]),
  )
const manifest = (html) =>
  Object.fromEntries([...html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)].map((m) => [textOf(m[1]), textOf(m[2])]))
const count = (html, part) => html.split(part).length - 1
const squash = (text) => text.replace(/\s+/g, ' ').trim()

const primarchs = readArchive('primarchs')
const chapters = readArchive('space-marines')
const admech = readArchive('admech')
const forges = admech.filter((m) => m.category === 'Forge World')
const entries = admech.filter((m) => m.category !== 'Forge World')
const sisters = readArchive('sororitas')

describe('start of the app', () => {
  it('opens the galaxy map when nothing usable is stored', () => {
    for (const storage of [{}, { 'astropath.nav': '{ not json' }]) {
      assert.equal(heading(renderApp(App, storage)), 'The Twenty Primarchs')
    }
  })

  it('says so when a stored record or view does not exist', () => {
    for (const view of ['primarch', 'lore', 'legion', 'forge', 'forge-lore', 'mech-entry', 'mech-lore', 'order', 'order-lore']) {
      for (const id of ['no-such-record', null]) assert.match(textOf(renderNav(App, view, id)), /Not found\./, view)
    }
    assert.match(textOf(renderNav(App, 'no-such-view')), /Unknown view\./)
  })

  it('marks the archive of the current view in the header', () => {
    const expected = {
      Primarchs: [['galaxy'], ['primarch', 'horus'], ['lore', 'horus'], ['legion', 'ultramarines']],
      'Adeptus Mechanicus': [['mechanicus'], ['forge', 'mars'], ['forge-lore', 'mars'], ['mech-entry', 'titan'], ['mech-lore', 'titan']],
      'Adepta Sororitas': [['sororitas'], ['order', 'celestine'], ['order-lore', 'celestine']],
    }
    for (const [archive, navs] of Object.entries(expected)) {
      for (const nav of navs) assert.deepEqual(activeArchive(renderNav(App, ...nav)), [archive], nav.join('/'))
    }
  })
})

describe('primarch archive', () => {
  it('maps every primarch except the Emperor, who is the core', () => {
    const html = renderNav(App, 'galaxy')
    assert.equal(count(html, 'class="galaxy-node '), primarchs.filter((p) => !p.isEmperor).length)
    assert.match(textOf(html), /The Emperor/)
  })

  it('shows the lexicon of every primarch, with a link to the record and to the legion', () => {
    for (const p of primarchs) {
      const html = renderNav(App, 'primarch', p.id)
      assert.equal(heading(html), p.name)
      assert.equal(crumb(html), p.name)
      assert.equal(chips(html).Homeworld, squash(p.homeworld))
      assert.equal(chips(html).Legion, p.isEmperor ? undefined : p.num)
      assert.match(textOf(html), /Read the complete file on /)
      const legion = chapters.find((c) => c.id === p.legionId)
      const link = textOf(html).match(/His Legion · .* Open file →/)?.[0]
      const expected = legion && `His Legion · ${legion.legionNumber} · ${legion.allegiance} ${legion.name ?? legion.title} Open file →`
      assert.equal(link, expected, p.id)
    }
  })

  it('shows the archive record of every primarch while its lore loads', () => {
    for (const p of primarchs) {
      const html = renderNav(App, 'lore', p.id)
      assert.equal(heading(html), p.name)
      assert.equal(manifest(html).Allegiance, p.allegiance)
      assert.equal(manifest(html).Passages, '—')
      assert.match(html, /Retrieving archive record/)
    }
  })

  it('shows every legion with the card of its primarch', () => {
    const legions = chapters.filter((c) => c.primarchId && c.lore)
    for (const legion of legions) {
      const html = renderNav(App, 'legion', legion.id)
      assert.equal(heading(html), legion.name ?? legion.title)
      const primarch = primarchs.find((p) => p.id === legion.primarchId)
      assert.ok(textOf(html).includes(`Primarch · ${primarch.num} ${primarch.name}`), legion.id)
    }
  })
})

describe('Mechanicus archive', () => {
  const byCategory = Map.groupBy(admech, (m) => m.category)

  it('shows one node for each record of the stored tab', () => {
    for (const [category, records] of byCategory) {
      const tab = category === 'Forge World' ? 'Forge Worlds' : category
      const html = renderNav(App, 'mechanicus', null, { 'astropath.mechTab': tab })
      assert.equal(count(html, 'class="mech-node '), records.length, tab)
      for (const r of records) assert.ok(textOf(html).includes(r.title.toUpperCase()), r.id)
    }
  })

  it('opens on the forge worlds', () => {
    assert.equal(heading(renderNav(App, 'mechanicus')), 'Forge Worlds of the Omnissiah')
  })

  it('shows the lexicon and the record of every forge world', () => {
    for (const f of forges) {
      const lexicon = renderNav(App, 'forge', f.id)
      assert.equal(heading(lexicon), f.title)
      assert.equal(chips(lexicon).Fabricator, squash(f.fabricator))
      const record = renderNav(App, 'forge-lore', f.id)
      assert.equal(heading(record), f.title)
      assert.equal(manifest(record)['Titan Legion'], squash(f.titanLegion))
    }
  })

  it('shows the filled fields of every other entry as chips, always in the same order', () => {
    const labels = {
      founded: 'Founded', tier: 'Tier', period: 'Period', homeworld: 'Homeworld', allegiance: 'Allegiance',
      aspect: 'Aspect', worship: 'Worship', dogma: 'Dogma', colors: 'Colors', strength: 'Strength',
      specialty: 'Specialty', status: 'Status',
    }
    for (const e of entries) {
      const html = renderNav(App, 'mech-entry', e.id)
      assert.equal(heading(html), e.title)
      const filled = Object.keys(labels).filter((key) => e[key])
      assert.deepEqual(Object.entries(chips(html)), filled.map((key) => [labels[key], squash(e[key])]), e.id)
    }
  })

  it('shows the record of every other entry', () => {
    for (const e of entries) {
      const html = renderNav(App, 'mech-lore', e.id)
      assert.equal(heading(html), e.title)
      assert.equal(manifest(html).Category, e.category)
      assert.equal(manifest(html).Homeworld, e.homeworld ? squash(e.homeworld) : undefined)
    }
  })
})

describe('Sororitas archive', () => {
  it('shows one panel for each record', () => {
    const html = renderNav(App, 'sororitas')
    assert.equal(count(html, 'class="sor-panel"'), sisters.length)
    for (const s of sisters) assert.ok(textOf(html).includes(s.title), s.id)
    assert.ok(textOf(html).includes(`${sisters.length} Archived Sororitas Records`))
  })

  it('shows the archive record of every panel, under the id the panel opens', () => {
    for (const s of sisters) {
      for (const view of ['order', 'order-lore']) {
        const html = renderNav(App, view, s.id)
        assert.equal(heading(html), s.title)
        assert.match(html, /Retrieving archive record/)
      }
    }
  })

  it('shows the lexicon of an Order Militant under its short id', () => {
    const orders = sisters.filter((s) => s.category === 'order-militant')
    for (const o of orders) {
      const html = renderNav(App, 'order', o.id.replace(/^order-/, ''))
      assert.equal(heading(html), o.name)
      assert.equal(chips(html).Matriarch, squash(o.matriarch))
    }
  })
})
