import { useMemo, useState } from 'react'
import type { Chapter, Primarch } from '@/data/types'
import { columnLayout, generateStars, interleaveByAllegiance, ringLayout } from '@/components/primarchs/galaxyUtils'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import GalaxyCore from '@/components/primarchs/GalaxyCore'
import GalaxyNode from '@/components/primarchs/GalaxyNode'
import GalaxyFocusPanel from '@/components/primarchs/GalaxyFocusPanel'
import ChapterList from '@/components/primarchs/ChapterList'

interface Props {
  primarchs: Primarch[]
  chapters: Chapter[]
  onOpen: (id: string) => void
  onOpenChapter: (id: string) => void
}

const STARS = generateStars()

export default function PrimarchsScreen({ primarchs: allPrimarchs, chapters, onOpen, onOpenChapter }: Props) {
  const primarchs = useMemo(() => allPrimarchs.filter(p => !p.isEmperor), [allPrimarchs])
  const emperor   = useMemo(() => allPrimarchs.find(p => p.isEmperor),    [allPrimarchs])

  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(primarchs[0]?.id ?? null)
  const [coreHover, setCoreHover] = useState(false)

  const active = hoveredId ?? focusedId

  const pointerProps = (id: string) => ({
    onMouseEnter: () => setHoveredId(id),
    onMouseLeave: () => { setFocusedId(id); setHoveredId(null) },
    onClick: () => onOpen(id),
  })
  const focus  = primarchs.find(p => p.id === active) ?? null

  const ordered   = useMemo(() => interleaveByAllegiance(primarchs), [primarchs])
  const phone     = useMediaQuery('(max-width: 720px)')
  const { width, height, core, orbits, nodes } = useMemo(
    () => phone ? columnLayout(ordered) : ringLayout(ordered),
    [phone, ordered],
  )

  const loyalCount   = primarchs.filter(p => p.allegiance === 'Loyalist').length
  const traitorCount = primarchs.filter(p => p.allegiance === 'Traitor').length

  return (
    <div>
      <div className="galaxy">
        <header className="galaxy-header">
          <div>
            <h1 className="galaxy-title">
              The Twenty<br /><em>Primarchs</em>
            </h1>
          </div>
          <p className="galaxy-sub">
            A navigational chart of the Emperor's gene-sons — their worlds, their Legions, and the paths they took into history.
          </p>
          <div className="galaxy-stats">
            <div>
              <div className="value">{primarchs.length}</div>
              <div className="label">On record</div>
            </div>
            <div>
              <div className="value" style={{ color: 'var(--loyal)' }}>{loyalCount}</div>
              <div className="label">Loyalist</div>
            </div>
            <div>
              <div className="value" style={{ color: 'var(--traitor)' }}>{traitorCount}</div>
              <div className="label">Traitor</div>
            </div>
          </div>
        </header>

        <div className="galaxy-stage">
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
            {STARS.map((s, i) => (
              <circle key={i} cx={s.x * width} cy={s.y * height} r={s.r}
                fill="currentColor" opacity={s.o}
                style={{ color: 'var(--text-muted)' }} />
            ))}

            {orbits.map(r => <circle key={r} cx={core.x} cy={core.y} r={r} className="galaxy-orbit" />)}

            {nodes.map(({ x, y, p, from }) => (
              <line key={`s-${p.id}`} x1={from.x} y1={from.y} x2={x} y2={y}
                className="galaxy-spoke"
                strokeWidth={active === p.id ? 1 : 0.5} />
            ))}

            <GalaxyCore
              emperor={emperor}
              x={core.x}
              y={core.y}
              coreHover={coreHover}
              onMouseEnter={() => setCoreHover(true)}
              onMouseLeave={() => setCoreHover(false)}
              onOpen={onOpen}
            />

            {/* Under every node, so that a wide target never covers the name of a neighbour. */}
            {nodes.map(({ p, x, y }) => (
              <circle key={p.id} data-primarch={p.id} cx={x} cy={y} className="galaxy-node-hit" {...pointerProps(p.id)} />
            ))}
            {nodes.map(node => (
              <GalaxyNode key={node.p.id} node={node} isActive={active === node.p.id} {...pointerProps(node.p.id)} />
            ))}
          </svg>

          <GalaxyFocusPanel focus={focus} onOpen={onOpen} />

          <div className="galaxy-legend">
            <div className="galaxy-legend-row">
              <span className="galaxy-legend-dot" style={{ background: 'var(--loyal)' }} />
              Loyalist
            </div>
            <div className="galaxy-legend-row">
              <span className="galaxy-legend-dot" style={{ background: 'var(--traitor)' }} />
              Traitor / Lost
            </div>
          </div>

          <div className="galaxy-hint">
            Hover a node · click to open the lexicon
          </div>
        </div>
      </div>

      <ChapterList chapters={chapters} onOpen={onOpenChapter} />
    </div>
  )
}
