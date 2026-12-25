import type { Legion, Primarch } from '@/data/types'
import { allegianceClass, formatFileId, withoutArticle } from '@/lib/lexicon'
import Lexicon from '@/components/shared/Lexicon'
import RecordLink from '@/components/shared/RecordLink'

interface Props {
  primarch: Primarch
  legion: Legion | null
  onBack: () => void
  onOpenRecord: () => void
  onOpenLegion: (id: string) => void
}

export default function PrimarchLexicon({ primarch, legion, onBack, onOpenRecord, onOpenLegion }: Props) {
  const metaLabel = primarch.isEmperor ? 'EMPEROR' : 'PRIMARCH'

  return (
    <Lexicon
      variant={primarch.isEmperor ? 'emperor' : 'primarch'}
      portrait={<img src={primarch.portrait} alt={primarch.name} decoding="async" />}
      meta={[
        `${metaLabel} · ${primarch.num}`,
        primarch.homeworld.toUpperCase(),
        `FILE · ${formatFileId(primarch.id)}`,
      ]}
      roman={primarch.roman}
      backLabel="Galaxy Map"
      onBack={onBack}
      kicker={<>
        <span className="lexicon-kicker-num">
          {primarch.roleLabel ?? 'Primarch'}{primarch.isEmperor ? '' : ` ${primarch.num}`}
        </span>
        <span>·</span>
        <span>{primarch.legion}</span>
      </>}
      name={primarch.name}
      epithet={primarch.epithet}
      chips={[
        { label: 'Homeworld', value: primarch.homeworld },
        { value: primarch.allegiance, className: allegianceClass(primarch.allegiance) },
        ...(!primarch.isEmperor ? [{ label: 'Legion', value: primarch.num }] : []),
        { label: 'Status', value: primarch.status },
      ]}
      lore={(primarch.lore ?? []).slice(0, 1)}
    >
      <RecordLink
        kicker={`Full Archive Record · ${metaLabel} · ${primarch.num}`}
        name={`Read the complete file on ${withoutArticle(primarch.name)}`}
        onOpen={onOpenRecord}
      />
      {legion && (
        <RecordLink
          className=""
          kicker={`His Legion · ${legion.num} · ${legion.allegiance}`}
          name={legion.name}
          arrow="Open file →"
          onOpen={() => onOpenLegion(legion.id)}
        />
      )}
    </Lexicon>
  )
}
