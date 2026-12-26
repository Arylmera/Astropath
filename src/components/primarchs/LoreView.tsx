import type { Primarch } from '@/data/types'
import { allegianceClass, formatFileId, withoutArticle } from '@/lib/lexicon'
import ArchiveLoreView from '@/components/shared/ArchiveLoreView'

interface Props {
  primarch: Primarch
  onBack: () => void
}

export default function LoreView({ primarch, onBack }: Props) {
  const metaLabel  = primarch.isEmperor ? 'EMPEROR' : 'PRIMARCH'
  const loyalClass = allegianceClass(primarch.allegiance)

  return (
    <ArchiveLoreView
      datasetKey="primarchs"
      archiveLabel="Segmentum Solar"
      classification="Classified · Vermilion"
      backLabel="Back to lexicon"
      id={primarch.id}
      filename={`FILE-${primarch.num}-${formatFileId(primarch.id)}`}
      title={primarch.name}
      epithet={primarch.epithet}
      kicker={<>
        <span>{metaLabel} · {primarch.num}</span>
        <span className="lore-mast-sep">—</span>
        <span>{primarch.legion}</span>
      </>}
      numeral={primarch.roman}
      manifest={[
        { label: 'Homeworld',  value: primarch.homeworld },
        { label: 'Allegiance', value: <span className={`lore-manifest-v ${loyalClass}`}>{primarch.allegiance}</span> },
        { label: 'Status',     value: primarch.status },
      ]}
      image={primarch.portrait}
      onBack={onBack}
      footerBackLabel={`${withoutArticle(primarch.name)} lexicon`}
    />
  )
}
