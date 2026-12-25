import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { startModuleLoader } from './helpers/app.mjs'
import { ids, readArchive, readAsset } from './helpers/archive.mjs'

let loader, DATA, loadLore
before(async () => {
  loader = await startModuleLoader()
  DATA = (await loader.load('/src/data/astropath.ts')).default
  loadLore = (await loader.load('/src/lib/datasets.ts')).loadLore
})
after(() => loader.close())

describe('archive data', () => {
  it('lists every primarch in index order, each with a portrait', () => {
    assert.deepEqual(ids(DATA.primarchs), ids(readArchive('primarchs')))
    assert.deepEqual(DATA.primarchs.filter((p) => !p.portrait), [])
  })

  it('lists the chapters that have a primarch and a lore summary', () => {
    const onDisk = readArchive('space-marines')
    const legions = onDisk.filter((c) => c.primarchId && c.lore)
    assert.ok(legions.length > 0 && legions.length < onDisk.length)
    assert.deepEqual(ids(DATA.legions), ids(legions))
  })

  it('links every legion to a primarch, and every primarch legion to a legion', () => {
    const primarchIds = new Set(ids(DATA.primarchs))
    const legionIds = new Set(ids(DATA.legions))
    assert.deepEqual(DATA.legions.filter((l) => !primarchIds.has(l.primarchId)), [])
    assert.deepEqual(ids(DATA.primarchs.filter((p) => p.legionId && !legionIds.has(p.legionId))), [])
  })

  it('puts every Mechanicus record in the forges or in its own category, in index order', () => {
    const onDisk = readArchive('admech')
    const inCategory = (category) => ids(onDisk.filter((m) => m.category === category))
    assert.deepEqual(ids(DATA.mechanicus), inCategory('Forge World'))
    const shown = [...DATA.mechanicus]
    for (const [category, entries] of Object.entries(DATA.mechCategories)) {
      assert.deepEqual(ids(entries), inCategory(category), category)
      shown.push(...entries)
    }
    assert.deepEqual(ids(shown).sort(), ids(onDisk).sort())
  })

  it('keeps every filled field of a Mechanicus entry', () => {
    const onDisk = new Map(readArchive('admech').map((m) => [m.id, m]))
    const fields = [
      'title', 'epithet', 'lore', 'founded', 'dogma', 'colors', 'specialty', 'aspect', 'worship',
      'tier', 'homeworld', 'allegiance', 'strength', 'status', 'period', 'image',
    ]
    for (const entry of Object.values(DATA.mechCategories).flat()) {
      for (const field of fields) {
        assert.deepEqual(entry[field], onDisk.get(entry.id)[field] || undefined, `${entry.id}.${field}`)
      }
    }
  })

  it('lists the Orders Militant without their file prefix', () => {
    const orders = readArchive('sororitas').filter((s) => s.category === 'order-militant')
    assert.deepEqual(ids(DATA.sororitas), ids(orders).map((id) => id.replace(/^order-/, '')))
  })
})

describe('loadLore', () => {
  const realFetch = globalThis.fetch
  let requested
  before(() => {
    requested = []
    globalThis.fetch = async (url) => {
      requested.push(url)
      return new Response(readAsset(url.replace('/src/assets/', '')))
    }
  })
  after(() => { globalThis.fetch = realFetch })

  it('returns the markdown file of every record', async () => {
    for (const archive of ['primarchs', 'admech', 'sororitas']) {
      for (const id of ids(readArchive(archive))) {
        const file = archive === 'primarchs' ? `${archive}/${id}/lore.md` : `${archive}/${id}.md`
        assert.ok(await loadLore(archive, id) === readAsset(file), file)
      }
    }
  })

  it('returns an empty text for an unknown record, without a request', async () => {
    requested.length = 0
    assert.equal(await loadLore('admech', 'no-such-record'), '')
    assert.deepEqual(requested, [])
  })

  it('rejects when the server refuses the file', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 404 }))
    await assert.rejects(loadLore('admech', 'mars'), /404/)
  })
})
