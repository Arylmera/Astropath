import type { Primarch } from '@/data/types'
import { activatable } from '@/lib/activatable'

interface Props {
  emperor: Primarch | undefined
  x: number
  y: number
  coreHover: boolean
  onMouseEnter: () => void
  onMouseLeave: () => void
  onOpen: (id: string) => void
}

export default function GalaxyCore({ emperor, x, y, coreHover, onMouseEnter, onMouseLeave, onOpen }: Props) {
  return (
    <g
      className={`galaxy-core-group ${coreHover ? 'hover' : ''}`}
      {...(emperor && activatable(() => onOpen(emperor.id)))}
      aria-label={emperor?.name}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocus={onMouseEnter}
      onBlur={onMouseLeave}
      style={{ cursor: emperor ? 'pointer' : 'default' }}
    >
      <circle cx={x} cy={y} r="72" fill="rgba(0,0,0,0.001)" />
      <circle cx={x} cy={y} r="60" className="galaxy-core-glow" />
      <circle cx={x} cy={y} r="38" className="galaxy-core-glow" />
      <circle cx={x} cy={y} r="24" className="galaxy-core" />
      <circle cx={x} cy={y} r="4" fill="var(--accent)" />
      <text x={x} y={y - 80} className="galaxy-core-label galaxy-core-label-sm">The Astronomican</text>
      <text x={x} y={y + 72} className="galaxy-core-label galaxy-core-label-hero">The Emperor</text>
      <text x={x} y={y + 92} className="galaxy-core-label galaxy-core-label-sm">Sol · Terra</text>
      {coreHover && (
        <text x={x} y={y + 112} className="galaxy-core-label galaxy-core-label-open">
          Open Lexicon →
        </text>
      )}
    </g>
  )
}
