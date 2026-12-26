import type { SororitasEntry } from '@/data/sororitasEntries'
import { formatFileId } from '@/lib/lexicon'
import ArchiveLoreView from '@/components/shared/ArchiveLoreView'

interface Props {
  entry: SororitasEntry
  onBack: () => void
  backLabel?: string
  footerBackLabel?: string
}

export default function SororitasRecordView({
  entry,
  onBack,
  backLabel = 'Back to archive',
  footerBackLabel = 'Sororitas archive lexicon',
}: Props) {
  return (
    <ArchiveLoreView
      datasetKey="sororitas"
      archiveLabel="Sororitas Archive"
      numeralClass="order-roman"
      id={entry.id}
      backLabel={backLabel}
      footerBackLabel={footerBackLabel}
      filename={`FILE-${formatFileId(entry.id)}`}
      title={entry.title}
      epithet={entry.page.replace(/_/g, ' ')}
      kicker={<>
        <span>Adepta Sororitas</span>
        <span className="lore-mast-sep">—</span>
        <span>{entry.subtitle}</span>
      </>}
      classification={entry.subtitle}
      numeral={entry.badge}
      manifest={[
        { label: 'Classification', value: entry.subtitle },
        { label: 'Archive Mark',   value: entry.badge },
      ]}
      image={entry.portrait ?? undefined}
      onBack={onBack}
    />
  )
}
