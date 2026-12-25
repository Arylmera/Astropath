import type { Forge } from '@/data/types'
import { formatFileId, withoutArticle } from '@/lib/lexicon'
import Lexicon from '@/components/shared/Lexicon'
import RecordLink from '@/components/shared/RecordLink'
import MechPortrait from './MechPortrait'

interface Props {
  forge: Forge
  onBack: () => void
  onOpenRecord: () => void
}

export default function ForgeLexicon({ forge, onBack, onOpenRecord }: Props) {
  return (
    <Lexicon
      variant="forge"
      portrait={<MechPortrait image={forge.image} />}
      portraitClass="forge-portrait"
      meta={[
        `FORGE · SEGMENTUM ${forge.segmentum.toUpperCase()}`,
        forge.primacy.toUpperCase(),
        `FILE · ${formatFileId(forge.id)}`,
      ]}
      roman="⚙"
      romanClass="forge-roman"
      backLabel="Forge Worlds"
      onBack={onBack}
      kicker={<>
        <span className="lexicon-kicker-num">Forge World</span>
        <span>·</span>
        <span>Segmentum {forge.segmentum}</span>
      </>}
      name={forge.name}
      epithet={forge.epithet}
      chips={[
        { label: 'Titan Legion', value: forge.titanLegion },
        { label: 'Dogma',        value: forge.dogma },
        { label: 'Colours',      value: forge.colors },
        { label: 'Primacy',      value: forge.primacy },
        { label: 'Fabricator',   value: forge.fabricator },
      ]}
      lore={(forge.lore ?? []).slice(0, 1)}
      loreLabel="Lore"
    >
      <RecordLink
        kicker={`Full Archive Record · FORGE WORLD · SEGMENTUM ${forge.segmentum.toUpperCase()}`}
        name={`Read the complete file on ${withoutArticle(forge.name)}`}
        onOpen={onOpenRecord}
      />
    </Lexicon>
  )
}
