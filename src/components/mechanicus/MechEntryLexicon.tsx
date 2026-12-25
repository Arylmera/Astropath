import type { MechEntry } from '@/data/types'
import { formatFileId, withoutArticle } from '@/lib/lexicon'
import Lexicon from '@/components/shared/Lexicon'
import RecordLink from '@/components/shared/RecordLink'
import { mechEntryFields } from './mechEntryFields'
import MechPortrait from './MechPortrait'

interface Props {
  entry: MechEntry
  onBack: () => void
  onOpenRecord: () => void
}

export default function MechEntryLexicon({ entry, onBack, onOpenRecord }: Props) {
  return (
    <Lexicon
      variant="forge"
      portrait={<MechPortrait image={entry.image} />}
      portraitClass="forge-portrait"
      meta={[
        entry.category.toUpperCase(),
        'ADEPTUS MECHANICUS',
        `FILE · ${formatFileId(entry.id)}`,
      ]}
      roman="⚙"
      romanClass="forge-roman"
      backLabel={entry.category}
      onBack={onBack}
      kicker={<>
        <span className="lexicon-kicker-num">{entry.category}</span>
        <span>·</span>
        <span>Adeptus Mechanicus</span>
      </>}
      name={entry.title}
      epithet={entry.epithet}
      chips={mechEntryFields(entry)}
      lore={(entry.lore ?? []).slice(0, 1)}
      loreLabel="Lore"
    >
      <RecordLink
        kicker={`Full Archive Record · ${entry.category.toUpperCase()}`}
        name={`Read the complete file on ${withoutArticle(entry.title)}`}
        onOpen={onOpenRecord}
      />
    </Lexicon>
  )
}
