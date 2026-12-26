import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { renderApp, renderNav, textOf } from './helpers/app.mjs'
import { readArchive } from './helpers/archive.mjs'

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
    for (const nav of [undefined, '{ not json', 'null', '7', '"galaxy"', '[]', '{}', '{"view":"no-such-view","id":null}', '{"view":"constructor"}']) {
      assert.equal(heading(renderApp({ 'astropath.nav': nav })), 'The Twenty Primarchs', nav)
    }
  })

  it('opens the forge worlds when the stored tab does not exist', () => {
    for (const tab of ['no-such-tab', 'constructor']) {
      assert.equal(heading(renderNav('mechanicus', null, { 'astropath.mechTab': tab })), 'Forge Worlds of the Omnissiah')
    }
  })

  it('says so when a stored record does not exist', () => {
    for (const view of ['primarch', 'lore', 'legion', 'legion-lore', 'chapter-lore', 'forge', 'forge-lore', 'mech-entry', 'mech-lore', 'order', 'order-lore']) {
      for (const id of ['no-such-record', null]) assert.match(textOf(renderNav(view, id)), /Not found\./, view)
    }
  })

  it('marks the archive of the current view in the header', () => {
    const expected = {
      Primarchs: [['galaxy'], ['primarch', 'horus'], ['lore', 'horus'], ['legion', 'ultramarines'], ['legion-lore', 'ultramarines'], ['chapter-lore', 'grey-knights']],
      'Adeptus Mechanicus': [['mechanicus'], ['forge', 'mars'], ['forge-lore', 'mars'], ['mech-entry', 'titan'], ['mech-lore', 'titan']],
      'Adepta Sororitas': [['sororitas'], ['order', 'celestine'], ['order-lore', 'celestine']],
    }
    for (const [archive, navs] of Object.entries(expected)) {
      for (const nav of navs) assert.deepEqual(activeArchive(renderNav(...nav)), [archive], nav.join('/'))
    }
  })
})

describe('primarch archive', () => {
  it('maps every primarch except the Emperor, who is the core', () => {
    const html = renderNav('galaxy')
    assert.equal(count(html, 'class="galaxy-node '), primarchs.filter((p) => !p.isEmperor).length)
    assert.match(textOf(html), /The Emperor/)
  })

  it('shows the lexicon of every primarch, with a link to the record and to the legion', () => {
    for (const p of primarchs) {
      const html = renderNav('primarch', p.id)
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
      const html = renderNav('lore', p.id)
      assert.equal(heading(html), p.name)
      assert.equal(manifest(html).Allegiance, p.allegiance)
      assert.equal(manifest(html).Passages, '—')
      assert.match(html, /Retrieving archive record/)
    }
  })

  it('shows the archive record of every legion while its lore loads', () => {
    for (const legion of chapters.filter((c) => c.primarchId && c.lore)) {
      const html = renderNav('legion-lore', legion.id)
      assert.equal(heading(html), legion.name ?? legion.title)
      assert.equal(crumb(html), legion.name ?? legion.title)
      assert.equal(manifest(html).Homeworld, squash(legion.homeworld))
      assert.equal(manifest(html).Allegiance, legion.allegiance)
      assert.match(html, /Retrieving archive record/)
    }
  })

  it('lists every chapter without a legion under the map, and shows its archive record', () => {
    const others = chapters.filter((c) => !c.primarchId)
    assert.equal(others.length, 8)
    const map = renderNav('galaxy')
    assert.deepEqual([...map.matchAll(/<span class="chapter-name">(.*?)<\/span>/g)].map((m) => textOf(m[1])), others.map((c) => c.title))
    for (const chapter of others) {
      const html = renderNav('chapter-lore', chapter.id)
      assert.equal(heading(html), chapter.title)
      assert.equal(crumb(html), chapter.title)
      assert.equal(manifest(html).Founding, chapter.founding)
      assert.equal(manifest(html).Primarch, chapter.primarch)
      assert.doesNotMatch(textOf(html), /Inconnu/)
      assert.match(html, /Retrieving archive record/)
    }
  })

  it('shows every legion with the card of its primarch', () => {
    const legions = chapters.filter((c) => c.primarchId && c.lore)
    for (const legion of legions) {
      const html = renderNav('legion', legion.id)
      assert.equal(heading(html), legion.name ?? legion.title)
      const primarch = primarchs.find((p) => p.id === legion.primarchId)
      assert.ok(textOf(html).includes(`Primarch · ${primarch.num} ${primarch.name}`), legion.id)
    }
  })
})

describe('Mechanicus archive', () => {
  const categories = new Set(admech.map((m) => m.category))

  it('shows one node for each record of the stored tab', () => {
    for (const category of categories) {
      const records = admech.filter((m) => m.category === category)
      const tab = category === 'Forge World' ? 'Forge Worlds' : category
      const html = renderNav('mechanicus', null, { 'astropath.mechTab': tab })
      assert.equal(count(html, 'class="mech-node '), records.length, tab)
      for (const r of records) assert.ok(textOf(html).includes(r.title.toUpperCase()), r.id)
    }
  })

  it('opens on the forge worlds', () => {
    assert.equal(heading(renderNav('mechanicus')), 'Forge Worlds of the Omnissiah')
  })

  it('shows the lexicon and the record of every forge world', () => {
    for (const f of forges) {
      const lexicon = renderNav('forge', f.id)
      assert.equal(heading(lexicon), f.title)
      assert.equal(chips(lexicon).Fabricator, squash(f.fabricator))
      const record = renderNav('forge-lore', f.id)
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
      const html = renderNav('mech-entry', e.id)
      assert.equal(heading(html), e.title)
      const filled = Object.keys(labels).filter((key) => e[key])
      assert.deepEqual(Object.entries(chips(html)), filled.map((key) => [labels[key], squash(e[key])]), e.id)
    }
  })

  it('shows the record of every other entry', () => {
    for (const e of entries) {
      const html = renderNav('mech-lore', e.id)
      assert.equal(heading(html), e.title)
      assert.equal(manifest(html).Category, e.category)
      assert.equal(manifest(html).Homeworld, e.homeworld ? squash(e.homeworld) : undefined)
    }
  })
})

describe('Sororitas archive', () => {
  it('shows one panel for each record', () => {
    const html = renderNav('sororitas')
    assert.equal(count(html, 'class="sor-panel"'), sisters.length)
    for (const s of sisters) assert.ok(textOf(html).includes(s.title), s.id)
    assert.ok(textOf(html).includes(`${sisters.length} Archived Sororitas Records`))
  })

  const isOrder = (record) => record.category === 'order-militant'

  it('opens the lexicon of an Order Militant from its panel', () => {
    for (const o of sisters.filter(isOrder)) {
      const html = renderNav('order', o.id)
      assert.equal(heading(html), o.name)
      assert.equal(chips(html).Matriarch, squash(o.matriarch))
      assert.match(textOf(html), /Read the complete file on /)
    }
  })

  it('opens the archive record of every other panel', () => {
    for (const s of sisters.filter((record) => !isOrder(record))) {
      const html = renderNav('order', s.id)
      assert.equal(heading(html), s.title)
      assert.match(html, /Retrieving archive record/)
    }
  })

  it('shows the archive record of every record', () => {
    for (const s of sisters) {
      const html = renderNav('order-lore', s.id)
      assert.equal(heading(html), s.title)
      assert.match(html, /Retrieving archive record/)
    }
  })
})
