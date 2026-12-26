import type { Legion } from '@/data/types'
import { allegianceClass, formatFileId } from '@/lib/lexicon'
import ArchiveLoreView from '@/components/shared/ArchiveLoreView'

interface Props {
  legion: Legion
  onBack: () => void
}

export default function LegionLoreView({ legion, onBack }: Props) {
  return (
    <ArchiveLoreView
      datasetKey="space-marines"
      archiveLabel="Legiones Astartes"
      classification="Classified · Vermilion"
      backLabel={`Back to ${legion.name}`}
      id={legion.id}
      filename={`FILE-${legion.num}-${formatFileId(legion.id)}`}
      title={legion.name}
      epithet={legion.motto}
      kicker={<>
        <span>LEGION · {legion.num}</span>
        <span className="lore-mast-sep">—</span>
        <span>{legion.primarch}</span>
      </>}
      numeral={legion.num}
      manifest={[
        { label: 'Homeworld',  value: legion.homeworld },
        { label: 'Allegiance', value: <span className={`lore-manifest-v ${allegianceClass(legion.allegiance)}`}>{legion.allegiance}</span> },
        { label: 'Founding',   value: legion.founding },
      ]}
      image={legion.image}
      onBack={onBack}
    />
  )
}
