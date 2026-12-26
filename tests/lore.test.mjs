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

  it('drops a cut caption or a note without the text under it', () => {
    assert.deepEqual(paragraphs(', a cut caption\nThe text\ngoes on.'), ['The text goes on.'])
    assert.deepEqual(paragraphs('Note: once canon.\n, a cut caption\nThe text.'), ['The text.'])
    assert.deepEqual(paragraphs('{{Stub}}\n, a cut caption\n\n<b>Note:</b> see talk.\nThe text.'), ['The text.'])
    assert.deepEqual(paragraphs('The text\n, of course, goes on.'), ['The text , of course, goes on.'])
  })

  it('shows every line of text of every record the app can open', () => {
    const letters = (text) => text.replace(/[^\p{L}\p{N}]+/gu, '')
    const visible = (line) => letters(line
      .replace(/\[https?:\S+ ([^\]]+)\]/g, '$1')
      .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1')
      .replace(/<[^>]+>|\{\{[^}]*\}\}/g, ''))
    // What the parser leaves out on purpose: an editor note or a cut caption at the start of a
    // paragraph, wiki links, a heading over nothing but videos, and the name of an image.
    const note = /^(?:Note:|, )/i
    const wiki = /^(?:## Videos$|(?:\[\[)?category:\S|[a-z]{2}:\S)/i
    const image = /^\s*(?:(?:File|Image):[^|]*|[^|]*\.(?:jpe?g|png|gif|webp|svg)\s*)(?:\||$)/i
    const hidden = []
    let lines = 0
    for (const archive of ['primarchs', 'admech', 'sororitas', 'space-marines']) {
      for (const id of ids(readArchive(archive))) {
        const path = archive === 'primarchs' ? `${archive}/${id}/lore.md` : `${archive}/${id}.md`
        const source = readAsset(path)
        const shown = letters(parse(source)
          .flatMap(({ title, paragraphs }) => [title ?? '', ...paragraphs.flatMap((block) => block.numbered ?? block)])
          .join(' '))
        let end = 0
        let atStart = true
        source.split(/\r?\n/).forEach((line, i) => {
          if (wiki.test(line) || (atStart && note.test(line))) return
          atStart = line === '' || line.startsWith('## ')
          lines++
          const text = visible(line.replace(image, ''))
          const start = shown.indexOf(text, end)
          if (start < 0) hidden.push(`${path}:${i + 1} ${line.slice(0, 60)}`)
          else end = start + text.length
        })
      }
    }
    assert.ok(lines > 10_000, `${lines} lines`)
    assert.deepEqual(hidden, [])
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
