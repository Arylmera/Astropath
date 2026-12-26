import type { Chapter } from '@/data/types'
import { allegianceClass, formatFileId, initials } from '@/lib/lexicon'
import ArchiveLoreView from '@/components/shared/ArchiveLoreView'

interface Props {
  chapter: Chapter
  onBack: () => void
}

export default function ChapterLoreView({ chapter, onBack }: Props) {
  return (
    <ArchiveLoreView
      datasetKey="space-marines"
      archiveLabel="Adeptus Astartes"
      classification="Classified · Vermilion"
      backLabel="Back to the galaxy map"
      footerBackLabel="the galaxy map"
      id={chapter.id}
      filename={`FILE-${formatFileId(chapter.id)}`}
      title={chapter.name}
      epithet={chapter.battleCry}
      kicker={<span>SPACE MARINE CHAPTER</span>}
      numeral={initials(chapter.name)}
      manifest={[
        { label: 'Allegiance', value: <span className={`lore-manifest-v ${allegianceClass(chapter.allegiance)}`}>{chapter.allegiance}</span> },
        { label: 'Founding',   value: chapter.founding },
        { label: 'Primarch',   value: chapter.primarch },
      ]}
      onBack={onBack}
    />
  )
}
