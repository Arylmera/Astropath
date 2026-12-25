export type DatasetKey = 'primarchs' | 'space-marines' | 'admech' | 'sororitas'

export interface LoreSection {
  title: string | null
  paragraphs: string[]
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

/** Splits a record at its `## ` headings; `title` is null for the text before the first one. */
export function parseLoreMarkdown(md: string): LoreSection[] {
  const lines = md.split(/\r?\n/)
  const sections: LoreSection[] = []
  let current: LoreSection = { title: null, paragraphs: [] }
  let buf: string[] = []

  const flushPara = () => {
    const joined = buf.join(' ').trim()
    buf = []
    if (!joined) return
    const cleaned = cleanLoreLine(joined)
    if (!cleaned) return
    if (/^,\s/.test(cleaned)) return
    if (/^Note:\s/i.test(cleaned)) return
    current.paragraphs.push(cleaned)
  }

  const flushSection = () => {
    flushPara()
    if (current.title !== null || current.paragraphs.length) {
      sections.push(current)
    }
    current = { title: null, paragraphs: [] }
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (/^##\s+/.test(line)) {
      flushSection()
      current.title = line.replace(/^##\s+/, '').trim()
    } else if (line === '') {
      flushPara()
    } else {
      buf.push(line)
    }
  }
  flushSection()
  return sections
}
