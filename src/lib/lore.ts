export type DatasetKey = 'primarchs' | 'space-marines' | 'admech' | 'sororitas'

export interface LoreSection {
  title: string | null
  /** In reading order: a text is a paragraph, an array is a list. */
  paragraphs: (string | string[] | { numbered: string[] })[]
}

// Lore is fetched as an asset rather than imported: `?raw` would inline ~11 MB
// of markdown into JS chunks (up to 615 kB each) for the engine to parse.
const loreUrls = import.meta.glob<string>('../assets/**/*.md', {
  eager: true,
  query: '?url',
  import: 'default',
})

function lorePath(datasetKey: DatasetKey, id: string): string {
  return datasetKey === 'primarchs'
    ? `../assets/primarchs/${id}/lore.md`
    : `../assets/${datasetKey}/${id}.md`
}

export async function loadLore(
  datasetKey: DatasetKey,
  id: string,
): Promise<string> {
  const url = loreUrls[lorePath(datasetKey, id)]
  if (!url) return ''
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Lore fetch failed: ${res.status}`)
  return res.text()
}

function cleanLoreLine(s: string): string {
  return s
    .replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/g, '$1')
    .replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .trim()
}

/** A category or a link to the same page in another language: it is about the wiki page, not about its subject. */
const WIKI_LINE = /^(?:\[\[)?(?:[Cc]ategory:\S|(?:[a-z]{2}|ES):\S)/

/** An image of a gallery, as `File:Name.jpg|caption` or `Name.jpg|caption`; a video has no extension. */
const GALLERY_LINE = /^\s*(?:(?:File|Image):[^|]*|[^|]*\.(?:jpe?g|png|gif|webp|svg)\s*)(?:\||$)/i

/** The rest of a cut image caption, or a note of the wiki editors. The text can start on the very next line. */
const NOT_LORE = /^(?:,|Note:)\s/i

/** Splits a record at its `## ` headings; `title` is null for the text before the first one. */
export function parseLoreMarkdown(md: string): LoreSection[] {
  const sections: LoreSection[] = []
  let current: LoreSection = { title: null, paragraphs: [] }
  let onlyImages = false
  let buf: string[] = []
  let list = null as { numbered: boolean; items: string[] } | null

  const flushPara = () => {
    const paragraph = cleanLoreLine(buf.join(' '))
    buf = []
    if (paragraph) current.paragraphs.push(paragraph)
  }

  const flushList = () => {
    const items = list?.items.map(cleanLoreLine).filter(Boolean) ?? []
    if (items.length) current.paragraphs.push(list?.numbered ? { numbered: items } : items)
    list = null
  }

  const flushSection = () => {
    flushPara()
    flushList()
    const empty = current.paragraphs.length === 0
    if (!empty || (current.title !== null && !onlyImages)) sections.push(current)
    current = { title: null, paragraphs: [] }
    onlyImages = false
  }

  const addItem = (item: string, numbered = false) => {
    flushPara()
    if (list?.numbered !== numbered) flushList()
    list ??= { numbered, items: [] }
    list.items.push(item)
  }

  let afterBlank = false
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trimEnd()
    if (WIKI_LINE.test(line)) continue
    if (/^##\s+/.test(line)) {
      flushSection()
      current.title = line.replace(/^##\s+/, '').trim()
    } else if (GALLERY_LINE.test(line)) {
      const caption = line.replace(GALLERY_LINE, '')
      if (caption) addItem(caption)
      else onlyImages = true
    } else if (/^\s*\*/.test(line)) {
      // A name between two asterisks loses both.
      addItem(line.replace(/^\s*\*([^*]+)\*(?=\s|$)/, '$1').replace(/^\s*\*+/, ''))
    } else if (/^#(?!#)/.test(line)) {
      addItem(line.slice(1), true)
    } else if (line === '') {
      flushPara()
      // The numbers of a list go on after an empty line.
      if (!list?.numbered) flushList()
    } else if (/^;\s/.test(line)) {
      // What is left of a cut caption: not a part of the text around it.
      flushPara()
      flushList()
      buf.push(line.slice(1))
      flushPara()
    } else if (list && !afterBlank && !/^\s/.test(line)) {
      // A line that starts with a space is what is left of a cut caption, not the rest of the item.
      list.items[list.items.length - 1] += ` ${line}`
    } else {
      flushList()
      const text = cleanLoreLine(line)
      if (buf.length || (text && !NOT_LORE.test(text))) buf.push(line)
    }
    afterBlank = line === ''
  }
  flushSection()
  return sections
}
