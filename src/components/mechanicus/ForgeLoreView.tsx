import type { Forge } from '@/data/types'
import MechLoreView from './MechLoreView'

interface Props {
  forge: Forge
  onBack: () => void
}

export default function ForgeLoreView({ forge, onBack }: Props) {
  return (
    <MechLoreView
      id={forge.id}
      title={forge.name}
      epithet={forge.epithet}
      kicker={<>
        <span>FORGE WORLD</span>
        <span className="lore-mast-sep">—</span>
        <span>Segmentum {forge.segmentum}</span>
      </>}
      manifest={[
        { label: 'Segmentum',    value: forge.segmentum },
        { label: 'Titan Legion', value: forge.titanLegion },
        { label: 'Fabricator',   value: forge.fabricator },
        { label: 'Primacy',      value: forge.primacy },
      ]}
      backLabel={`Back to ${forge.name} lexicon`}
      onBack={onBack}
      image={forge.image}
    />
  )
}
