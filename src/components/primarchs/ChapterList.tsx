import type { Chapter } from '@/data/types'

interface Props {
  chapters: Chapter[]
  onOpen: (id: string) => void
}

export default function ChapterList({ chapters, onOpen }: Props) {
  return (
    <section className="chapters" aria-labelledby="chapters-title">
      <h2 id="chapters-title">Chapters of the Adeptus Astartes</h2>
      <p>Later brotherhoods, apart from the first legions. Each opens its full archive record.</p>
      <div className="chapters-grid">
        {chapters.map(chapter => (
          <button key={chapter.id} className="chapter-card" onClick={() => onOpen(chapter.id)}>
            <span className="chapter-name">{chapter.name}</span>
            <span className="chapter-sub">Founding · {chapter.founding}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
