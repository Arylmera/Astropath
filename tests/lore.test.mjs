import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { parseLoreMarkdown as parse } from '@/lib/lore'
import { ids, readArchive, readAsset } from './helpers/archive.mjs'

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

  it('makes a list of the lines that start with an asterisk', () => {
    assert.deepEqual(paragraphs('Wars:\n*The [[First]] one\n** A battle\n *The second\nwent on.\n\nThen peace.\n\n*Alone* — again'), [
      'Wars:', ['The First one', 'A battle', 'The second went on.'], 'Then peace.', ['Alone — again'],
    ])
  })

  it('keeps a note or a caption that continues a list line', () => {
    assert.deepEqual(paragraphs('*One\nNote: see above.\n*Two\n, the last'), [['One Note: see above.', 'Two , the last']])
  })

  it('keeps what is left of an image caption out of the list line above it', () => {
    assert.deepEqual(paragraphs('*One.\n heraldry\n*Two.\nIt goes on.'), [['One.'], 'heraldry', ['Two. It goes on.']])
  })

  it('drops the wiki categories and the links to other languages', () => {
    assert.deepEqual(paragraphs('The end.\nes:Horus\nES:Horus\nCategory:H\ncategory:H\n[[Category:Black Legion]]\n\nCategory:Primarchs'), ['The end.'])
    assert.deepEqual(paragraphs('Category: a word of the text.\n\nHe said: go.'), ['Category: a word of the text.', 'He said: go.'])
  })

  it('shows the caption of a gallery line, and drops a line without one', () => {
    assert.deepEqual(paragraphs('Text.\nFile:A_b.png|A [[Titan]], red\nC d.jpg|A tank\ngoes on.\nFile:A video - Part 1\nE.webp\n\nEnd of file.png handling | here.'), [
      'Text.', ['A Titan, red', 'A tank goes on.'], 'End of file.png handling | here.',
    ])
  })

  it('leaves out a section that held nothing but lines without a caption', () => {
    assert.deepEqual(parse('## Videos\n\nFile:A video\n\n## Fate\n').map((section) => section.title), ['Fate'])
  })

  it('makes one numbered list of the lines that start with a number sign', () => {
    assert.deepEqual(paragraphs('Key:\n# One\n\n#Two\n* A star\n# Again\n\nText.'), [
      'Key:', { numbered: ['One', 'Two'] }, ['A star'], { numbered: ['Again'] }, 'Text.',
    ])
  })

  it('gives a line that starts with a semicolon a paragraph of its own, without it', () => {
    assert.deepEqual(paragraphs('Before.\n; note the skin\nAfter.'), ['Before.', 'note the skin', 'After.'])
  })

  it('drops what is not lore: editor notes, cut captions and lines of markup only', () => {
    assert.deepEqual(paragraphs('Note: see talk page.\n\n, a cut caption\n\n{{Stub}}\n\nKept.'), ['Kept.'])
  })

  it('finds text and no leftover wiki link in every record the app can open', () => {
    for (const archive of ['primarchs', 'admech', 'sororitas', 'space-marines']) {
      for (const id of ids(readArchive(archive))) {
        const path = archive === 'primarchs' ? `${archive}/${id}/lore.md` : `${archive}/${id}.md`
        const text = paragraphs(readAsset(path)).flatMap((block) => block.numbered ?? block).join('\n')
        assert.ok(text.length > 0, path)
        assert.doesNotMatch(text, /\[\[|\]\]|<\/?\w+>|^[*#;]|Category:\S|^es:|^File:|\.(?:jpe?g|png|gif|webp|svg)\|/im, path)
      }
    }
  })
})
