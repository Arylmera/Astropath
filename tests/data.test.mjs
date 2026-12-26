import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, vi } from 'vitest'
import DATA from '@/data/astropath'
import { loadLore } from '@/lib/lore'
import { ids, readArchive, readAsset } from './helpers/archive.mjs'

// The fields a page cannot do without. A fetch script fills only a part of them.
const REQUIRED = {
  primarchs: () => ['num', 'roman', 'name', 'epithet', 'legion', 'homeworld', 'allegiance', 'status', 'lore'],
  'space-marines': (record) => record.primarchId
    ? ['legionNumber', 'title', 'homeworld', 'allegiance', 'founding', 'colors', 'lore']
    : ['title', 'founding', 'primarch', 'allegiance'],
  admech: (record) => record.category === 'Forge World'
    ? ['title', 'epithet', 'segmentum', 'titanLegion', 'fabricator', 'dogma', 'colors', 'primacy', 'lore']
    : ['category', 'title', 'epithet', 'lore'],
  sororitas: (record) => record.category === 'order-militant'
    ? ['title', 'page', 'name', 'matriarch', 'epithet', 'convent', 'founded', 'parish', 'dogma', 'colors', 'icon', 'glass', 'lore']
    : ['title', 'page'],
}

describe('archive data', () => {
  it.each(Object.keys(REQUIRED))('has every field that the pages of %s need', (archive) => {
    const gaps = readArchive(archive).flatMap((record) => {
      const missing = REQUIRED[archive](record).filter((field) => !record[field]?.length)
      return missing.length ? [`${archive}/${record.id} lacks: ${missing.join(', ')}`] : []
    })
    assert.deepEqual(gaps, [], `Fill these fields by hand:\n${gaps.join('\n')}`)
  })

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

  it('lists the other chapters apart', () => {
    assert.deepEqual(ids(DATA.chapters), ids(readArchive('space-marines').filter((c) => !c.primarchId)))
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

  it('lists the Orders Militant under the id of their file', () => {
    const orders = readArchive('sororitas').filter((s) => s.category === 'order-militant')
    assert.deepEqual(ids(DATA.sororitas), ids(orders))
  })
})

describe('loadLore', () => {
  const fetch = vi.fn()
  beforeEach(() => {
    fetch.mockReset().mockImplementation(async (url) => new Response(readAsset(url.replace('/src/assets/', ''))))
    vi.stubGlobal('fetch', fetch)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('returns the markdown file of every record', async () => {
    for (const archive of ['primarchs', 'admech', 'sororitas', 'space-marines']) {
      for (const id of ids(readArchive(archive))) {
        const file = archive === 'primarchs' ? `${archive}/${id}/lore.md` : `${archive}/${id}.md`
        assert.ok(await loadLore(archive, id) === readAsset(file), file)
      }
    }
  })

  it('returns an empty text for an unknown record, without a request', async () => {
    assert.equal(await loadLore('admech', 'no-such-record'), '')
    assert.equal(fetch.mock.calls.length, 0)
  })

  it('rejects when the server refuses the file', async () => {
    fetch.mockResolvedValue(new Response('', { status: 404 }))
    await assert.rejects(loadLore('admech', 'mars'), /404/)
  })
})
