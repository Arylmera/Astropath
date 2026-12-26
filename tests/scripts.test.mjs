import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, it } from 'vitest'

// The scripts run on a copy of the archives, with a stand-in for the wiki.
const ROOT = join(import.meta.dirname, '..')
const DATA = { primarchs: 'horus/data.json', admech: 'mars.json', sororitas: 'celestine.json', 'space-marines': 'ultramarines.json' }
const LORE = { primarchs: 'horus/lore.md', admech: 'mars.md', sororitas: 'celestine.md', 'space-marines': 'ultramarines.md' }

let temp, assets
beforeAll(() => {
  temp = mkdtempSync(join(tmpdir(), 'astropath-'))
  assets = join(temp, 'assets')
})
afterAll(() => rmSync(temp, { recursive: true, force: true }))

function run(script, wiki, change = () => {}) {
  rmSync(assets, { recursive: true, force: true })
  cpSync(join(ROOT, 'src/assets'), assets, { recursive: true })
  change()
  const stub = join(temp, 'wiki.mjs')
  writeFileSync(stub, `globalThis.setTimeout = (done) => setImmediate(done)\nglobalThis.fetch = async (url) => { ${wiki} }\n`)
  return spawnSync(process.execPath, ['--import', `file:///${stub.replaceAll('\\', '/')}`, join(ROOT, 'scripts', script), assets], { encoding: 'utf8' })
}

const PAGE = `return Response.json({ parse: { wikitext: { '*': "'''Fresh''' text.\\n\\n== Rise ==\\nMore [[Mars|text]]." } } })`
const read = (folder, file) => readFileSync(join(assets, folder, file), 'utf8')
const onFile = (folder, file) => readFileSync(join(ROOT, 'src/assets', folder, file), 'utf8')
const order = (json) => JSON.parse(json).order

for (const folder of Object.keys(DATA)) {
  describe(`fetch-${folder}`, () => {
    it('refreshes the lore the app reads and keeps every curated field', () => {
      const { status, stderr } = run(`fetch-${folder}.mjs`, PAGE)
      assert.equal(status, 0, stderr)
      assert.equal(read(folder, LORE[folder]), 'Fresh text.\n\n## Rise\n\nMore text.\n')
      assert.equal(read(folder, DATA[folder]), onFile(folder, DATA[folder]))
      assert.deepEqual(order(read(folder, 'index.json')), order(onFile(folder, 'index.json')))
      assert.deepEqual(readdirSync(join(assets, folder)), readdirSync(join(ROOT, 'src/assets', folder)))
    })

    it('leaves a record as it is when its page cannot be read', () => {
      const { status } = run(`fetch-${folder}.mjs`, `return new Response('', { status: 503 })`)
      assert.equal(status, 1)
      for (const file of [LORE[folder], DATA[folder]]) assert.equal(read(folder, file), onFile(folder, file))
    })
  })
}

describe('a record that is not on file yet', () => {
  const forgetMars = () => {
    const index = JSON.parse(read('admech', 'index.json'))
    writeFileSync(join(assets, 'admech/index.json'), JSON.stringify({ ...index, order: index.order.filter((id) => id !== 'mars') }))
    for (const file of ['mars.json', 'mars.md']) rmSync(join(assets, 'admech', file))
  }

  it('is added at the end of the index', () => {
    run('fetch-admech.mjs', PAGE, forgetMars)
    assert.equal(JSON.parse(read('admech', 'mars.json')).title, 'Mars')
    assert.equal(order(read('admech', 'index.json')).at(-1), 'mars')
  })

  it('is not added when its page cannot be read', () => {
    run('fetch-admech.mjs', `return new Response('', { status: 503 })`, forgetMars)
    assert.ok(!readdirSync(join(assets, 'admech')).includes('mars.json'))
    assert.ok(!order(read('admech', 'index.json')).includes('mars'))
  })
})

it('fills a missing field without touching the others', () => {
  const { title, ...rest } = JSON.parse(onFile('admech', 'mars.json'))
  run('fetch-admech.mjs', PAGE, () => writeFileSync(join(assets, 'admech/mars.json'), JSON.stringify(rest)))
  assert.deepEqual(JSON.parse(read('admech', 'mars.json')), { ...rest, title })
})

it('fetches only the primarch portraits that are missing', () => {
  const wiki = `return String(url).includes('api.php')
    ? Response.json({ query: { pages: { 1: { original: { source: 'https://wiki.test/a.png' } } } } })
    : new Response('image')`
  const portraits = (id) => readdirSync(join(assets, 'primarchs', id)).filter((name) => name.startsWith('portrait.'))
  const { status } = run('fetch-primarch-images.mjs', wiki, () => {
    for (const name of portraits('horus')) rmSync(join(assets, 'primarchs/horus', name))
  })
  assert.equal(status, 0)
  assert.equal(read('primarchs', 'horus/portrait.png'), 'image')
  assert.equal(portraits('horus').length, 1)
  assert.deepEqual(portraits('corax'), ['portrait.webp'])
})
