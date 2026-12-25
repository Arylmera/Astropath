import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { loadLore, type DatasetKey } from '@/lib/datasets'

interface LoreSection {
  title: string | null
  paragraphs: string[]
}

interface LoreState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  sections?: LoreSection[]
  error?: string
}

const IDLE: LoreState = { status: 'idle' }
const _loreCache: Record<string, LoreState> = {}
const _listeners = new Set<() => void>()

function subscribeLore(fn: () => void) {
  _listeners.add(fn)
  return () => { _listeners.delete(fn) }
}

function setLore(key: string, state: LoreState) {
  _loreCache[key] = state
  _listeners.forEach(fn => fn())
}

function cleanLoreLine(s: string): string {
  return s
    .replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/g, '$1')
    .replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .trim()
}

function parseLoreMarkdown(md: string): LoreSection[] {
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

function useLoreDocument(datasetKey: DatasetKey, id: string | null): LoreState {
  const cacheKey = id ? `${datasetKey}:${id}` : null
  const getSnapshot = () => (cacheKey && _loreCache[cacheKey]) || IDLE
  const state = useSyncExternalStore(subscribeLore, getSnapshot, getSnapshot)
  useEffect(() => {
    // Cache is shared, so an entry that already exists is loading or settled elsewhere.
    if (!cacheKey || !id || _loreCache[cacheKey]) return
    setLore(cacheKey, { status: 'loading' })
    loadLore(datasetKey, id)
      .then(text => setLore(cacheKey, { status: 'ready', sections: parseLoreMarkdown(text) }))
      .catch(err => setLore(cacheKey, { status: 'error', error: String(err) }))
  }, [cacheKey, datasetKey, id])
  return state
}

function sectionId(title: string | null, idx: number): string {
  return 'sec-' + (title
    ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : `intro-${idx}`)
}

interface LoreDocumentProps {
  datasetKey: DatasetKey
  id: string
}

function LoreDocument({ datasetKey, id }: LoreDocumentProps) {
  const doc = useLoreDocument(datasetKey, id)
  if (doc.status === 'loading' || doc.status === 'idle') {
    return <div className="lore-doc-state">Retrieving archive record…</div>
  }
  if (doc.status === 'error') {
    return <div className="lore-doc-state">Record unavailable.</div>
  }
  if (!doc.sections || doc.sections.length === 0) {
    return <div className="lore-doc-state">No record on file.</div>
  }
  return (
    <div className="lore-doc">
      {doc.sections.map((s, i) => (
        <section key={i} id={sectionId(s.title, i)} className="lore-doc-section">
          {s.title && (
            <h3 className="lore-doc-h">
              <span className="lore-doc-h-rule" />
              <span className="lore-doc-h-num">§{String(i).padStart(2, '0')}</span>
              <span className="lore-doc-h-txt">{s.title}</span>
            </h3>
          )}
          {s.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
        </section>
      ))}
    </div>
  )
}

export interface ManifestField {
  label: string
  value: ReactNode
}

export interface ArchiveLoreViewProps {
  datasetKey: DatasetKey
  id: string
  filename: string
  title: string
  epithet?: string
  kicker: ReactNode
  classification: string
  archiveLabel: string
  numeral: ReactNode
  numeralClass?: string
  manifest: ManifestField[]
  image?: string
  onBack: () => void
  backLabel?: string
  footerBackLabel?: string
}

export default function ArchiveLoreView({
  datasetKey,
  id,
  filename,
  title,
  epithet,
  kicker,
  classification,
  archiveLabel,
  numeral,
  numeralClass,
  manifest,
  image,
  onBack,
  backLabel,
  footerBackLabel,
}: ArchiveLoreViewProps) {
  const doc = useLoreDocument(datasetKey, id)

  const passages     = doc.status === 'ready' ? doc.sections!.reduce((n, s) => n + s.paragraphs.length, 0) : null
  const sectionCount = doc.status === 'ready' ? doc.sections!.filter(s => s.title).length : null
  const titledSections = doc.status === 'ready'
    ? doc.sections!.map((s, i) => ({ ...s, idx: i, anchor: sectionId(s.title, i) })).filter(s => s.title)
    : []

  return (
    <div className="view">
      {image && (
        <div className="lore-portrait-bg">
          <img src={image} alt="" aria-hidden loading="lazy" decoding="async" />
        </div>
      )}
      <div className="lore-view">
        <header className="lore-mast">
          <div className="lore-mast-top">
            <div className="lore-mast-rail">
              <span className="lore-mast-mark">ASTROPATH</span>
              <span className="lore-mast-sep">/</span>
              <span>Archive Record</span>
              <span className="lore-mast-sep">/</span>
              <span>{filename}</span>
            </div>
            <div className="lore-mast-rail right">
              <span>{classification}</span>
              <span className="lore-mast-sep">/</span>
              <span>{archiveLabel}</span>
            </div>
          </div>

          <button className="back-btn lore-mast-back" onClick={onBack}>← {backLabel ?? 'Back to lexicon'}</button>

          <div className="lore-mast-body">
            <div className={`lore-mast-numeral${numeralClass ? ` ${numeralClass}` : ''}`} aria-hidden>
              {numeral}
            </div>
            <div className="lore-mast-title">
              <div className="lore-mast-kicker">
                <span className="lore-mast-dot" />
                {kicker}
              </div>
              <h1 className="lore-mast-name">{title}</h1>
              {epithet && <div className="lore-mast-epithet">"{epithet}"</div>}
            </div>
          </div>

          <dl className="lore-manifest">
            {manifest.map((f, i) => (
              <div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>
            ))}
            <div><dt>Passages</dt><dd>{passages ?? '—'}</dd></div>
            <div><dt>Sections</dt><dd>{sectionCount ?? '—'}</dd></div>
          </dl>
        </header>

        <div className="lore-grid">
          <aside className="lore-toc">
            <div className="lore-toc-head">Table of Contents</div>
            {titledSections.length > 0 ? (
              <ol className="lore-toc-list">
                {titledSections.map((s, i) => (
                  <li key={s.anchor}>
                    <a
                      href={`#${s.anchor}`}
                      onClick={e => {
                        e.preventDefault()
                        document.getElementById(s.anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                    >
                      <span className="lore-toc-num">§{String(i + 1).padStart(2, '0')}</span>
                      <span className="lore-toc-name">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="lore-toc-empty">—</div>
            )}
          </aside>

          <article className="lore-article">
            <div className="lore-article-meta">
              <span>SOURCE · Warhammer 40k Fandom · CC-BY-SA</span>
              <span>{filename}</span>
            </div>
            <LoreDocument datasetKey={datasetKey} id={id} />
            <footer className="lore-end">
              <span className="lore-end-rule" />
              <span className="lore-end-stamp">End of Record</span>
              <span className="lore-end-rule" />
            </footer>
            <div className="lore-article-back">
              <button className="back-btn" onClick={onBack}>
                ← Return to {footerBackLabel ?? title} lexicon
              </button>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}
