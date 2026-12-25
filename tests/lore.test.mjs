import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { startModuleLoader } from './helpers/app.mjs'
import { ids, readArchive, readAsset } from './helpers/archive.mjs'

let loader, parse
before(async () => {
  loader = await startModuleLoader()
  parse = (await loader.load('/src/lib/lore.ts')).parseLoreMarkdown
})
after(() => loader.close())

const paragraphs = (md) => parse(md).flatMap((section) => section.paragraphs)

describe('parseLoreMarkdown', () => {
  it('starts a section at each heading and keeps the text before the first one untitled', () => {
    assert.deepEqual(parse('Intro.\n\n## History\n\nOne.\n\nTwo.\n\n## Fate\n'), [
      { title: null, paragraphs: ['Intro.'] },
      { title: 'History', paragraphs: ['One.', 'Two.'] },
      { title: 'Fate', paragraphs: [] },
    ])
  })

  it('has no section for an empty record', () => {
    assert.deepEqual(parse(''), [])
    assert.deepEqual(parse('\n \n'), [])
  })

  it('joins the lines of a paragraph, with either line ending', () => {
    assert.deepEqual(paragraphs('One\ntwo.\n\nThree.'), ['One two.', 'Three.'])
    assert.deepEqual(paragraphs('One\r\ntwo.\r\n\r\nThree.'), ['One two.', 'Three.'])
  })

  it('removes wiki markup and keeps its visible text', () => {
    assert.deepEqual(
      paragraphs('See [[Terra|the Throneworld]], [[Mars]] and [https://example.test/a the source].<ref name="x">{{Cite}}'),
      ['See the Throneworld, Mars and the source.'],
    )
  })

  it('drops what is not lore: editor notes, cut captions and lines of markup only', () => {
    assert.deepEqual(paragraphs('Note: see talk page.\n\n, a cut caption\n\n{{Stub}}\n\nKept.'), ['Kept.'])
  })

  it('finds text and no leftover wiki link in every record the app can open', () => {
    for (const archive of ['primarchs', 'admech', 'sororitas']) {
      for (const id of ids(readArchive(archive))) {
        const path = archive === 'primarchs' ? `${archive}/${id}/lore.md` : `${archive}/${id}.md`
        const text = paragraphs(readAsset(path)).join('\n')
        assert.ok(text.length > 0, path)
        assert.doesNotMatch(text, /\[\[|\]\]|<\/?\w+>/, path)
      }
    }
  })
})
