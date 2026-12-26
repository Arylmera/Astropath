import type { MechEntry } from '@/data/types'
import MechLoreView from './MechLoreView'

interface Props {
  entry: MechEntry
  onBack: () => void
}

export default function MechEntryLoreView({ entry, onBack }: Props) {
  return (
    <MechLoreView
      id={entry.id}
      title={entry.title}
      epithet={entry.epithet}
      kicker={<>
        <span>{entry.category.toUpperCase()}</span>
        <span className="lore-mast-sep">—</span>
        <span>Adeptus Mechanicus</span>
      </>}
      manifest={[
        { label: 'Category', value: entry.category },
        ...(entry.homeworld ? [{ label: 'Homeworld', value: entry.homeworld }] : []),
        ...(entry.status    ? [{ label: 'Status',    value: entry.status    }] : []),
      ]}
      backLabel={`Back to ${entry.title} lexicon`}
      onBack={onBack}
      image={entry.image}
    />
  )
}
