import type { ReactNode } from 'react'
import { useLoreDocument, type LoreDocument } from '@/hooks/useLoreDocument'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { DatasetKey } from '@/lib/lore'

/** With its position, because a record can use a title twice. */
function sectionId(title: string | null, idx: number): string {
  const slug = (title ?? 'intro').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `sec-${idx}-${slug}`
}

function scrollToSection(anchor: string) {
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(anchor)?.scrollIntoView({ behavior: lessMotion ? 'auto' : 'smooth', block: 'start' })
}

function LoreArticle({ doc }: { doc: LoreDocument }) {
  if (doc.status === 'loading') {
    return <div className="lore-doc-state">Retrieving archive record…</div>
  }
  if (doc.status === 'error') {
    return (
      <div className="lore-doc-state">
        <p>Record unavailable.</p>
        <button className="back-btn" onClick={doc.retry}>Try again</button>
      </div>
    )
  }
  if (doc.sections.length === 0) {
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
          {s.paragraphs.map((p, j) => {
            if (typeof p === 'string') return <p key={j}>{p}</p>
            const List = Array.isArray(p) ? 'ul' : 'ol'
            const items = Array.isArray(p) ? p : p.numbered
            return <List key={j}>{items.map((item, k) => <li key={k}>{item}</li>)}</List>
          })}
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
  // Above 960px the text has its own scroll bar (see .lore-article), so the keyboard must reach it.
  const textScrolls = useMediaQuery('(min-width: 961px)')

  const sections       = doc.status === 'ready' ? doc.sections : null
  const passages       = sections?.reduce((n, s) => n + s.paragraphs.length, 0)
  const titledSections = (sections ?? [])
    .map((s, i) => ({ title: s.title, anchor: sectionId(s.title, i) }))
    .filter(s => s.title)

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
            <div><dt>Sections</dt><dd>{sections ? titledSections.length : '—'}</dd></div>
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
                        scrollToSection(s.anchor)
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

          <article className="lore-article" tabIndex={textScrolls ? 0 : undefined} aria-label={title}>
            <div className="lore-article-meta">
              <span>SOURCE · Warhammer 40k Fandom · CC-BY-SA</span>
              <span>{filename}</span>
            </div>
            <LoreArticle doc={doc} />
            <footer className="lore-end">
              <span className="lore-end-rule" />
              <span className="lore-end-stamp">End of Record</span>
              <span className="lore-end-rule" />
            </footer>
            <div className="lore-article-back">
              <button className="back-btn" onClick={onBack}>
                ← Return to {footerBackLabel ?? `${title} lexicon`}
              </button>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}
