export type DatasetKey = 'primarchs' | 'space-marines' | 'admech' | 'sororitas'

export interface LoreSection {
  title: string | null
  /** In reading order: a text is a paragraph, an array is a list. */
  paragraphs: (string | string[])[]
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
const WIKI_LINE = /^(?:\[\[)?(?:Category:\S|(?:[a-z]{2}|ES):\S)/

/** Splits a record at its `## ` headings; `title` is null for the text before the first one. */
export function parseLoreMarkdown(md: string): LoreSection[] {
  const sections: LoreSection[] = []
  let current: LoreSection = { title: null, paragraphs: [] }
  let buf: string[] = []
  let list: string[] = []

  const flushPara = () => {
    const paragraph = cleanLoreLine(buf.join(' '))
    buf = []
    if (paragraph && !/^,\s|^Note:\s/i.test(paragraph)) current.paragraphs.push(paragraph)
  }

  const flushBlock = () => {
    flushPara()
    const items = list.map(cleanLoreLine).filter(Boolean)
    if (items.length) current.paragraphs.push(items)
    list = []
  }

  const flushSection = () => {
    flushBlock()
    if (current.title !== null || current.paragraphs.length) sections.push(current)
    current = { title: null, paragraphs: [] }
  }

  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trimEnd()
    if (WIKI_LINE.test(line)) continue
    if (/^##\s+/.test(line)) {
      flushSection()
      current.title = line.replace(/^##\s+/, '').trim()
    } else if (/^\s*\*/.test(line)) {
      flushPara()
      // A name between two asterisks loses both.
      list.push(line.replace(/^\s*\*([^*]+)\*(?=\s|$)/, '$1').replace(/^\s*\*+/, ''))
    } else if (line === '') {
      flushBlock()
    } else if (list.length) {
      list[list.length - 1] += ` ${line}`
    } else {
      buf.push(line)
    }
  }
  flushSection()
  return sections
}
