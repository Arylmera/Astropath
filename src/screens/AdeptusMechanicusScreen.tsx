import { useState, useMemo } from 'react'
import type { Forge } from '@/data/types'
import type { MechEntry, MechCategory } from '@/data/types/MechEntry'
import { TABS, type Tab } from '@/screens/mechTabs'
import { activatable } from '@/lib/activatable'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import MechanicalCog from '@/components/mechanicus/MechanicalCog'
import { mechEntryFields } from '@/components/mechanicus/mechEntryFields'
import { chainLayout, ringLayout, type DiagramNode } from '@/components/mechanicus/diagramLayout'
import { wrapLabel } from '@/components/mechanicus/wrapLabel'

// ---- Tab config ------------------------------------------------------------

const TAB_META: Record<Tab, { title: string; lede: string }> = {
  'Forge Worlds': {
    title: 'Forge Worlds of the Omnissiah',
    lede:  'Seven principal foundries whose god-engines and pattern-blades arm the Imperium. Select a forge to unseal its schematic.',
  },
  'Organisation': {
    title: 'Organisations of the Machine Cult',
    lede:  'The bodies, councils, and brotherhoods that govern the Adeptus Mechanicus across the galaxy.',
  },
  'Theology': {
    title: 'Theology of the Omnissiah',
    lede:  'The sacred tenets, divine aspects, and holy doctrine venerated by the Cult Mechanicus.',
  },
  'Rank': {
    title: 'Ranks of the Long Path',
    lede:  'From initiate Tech-Priest to Fabricator-General — the ordained hierarchy of the Machine God\'s servants.',
  },
  'Character': {
    title: 'Notable Servants of the Machine',
    lede:  'Individuals who have shaped the fate of the Adeptus Mechanicus — from legendary archmagos to arch-heretics.',
  },
  'Military': {
    title: 'Military Assets of the Forge Worlds',
    lede:  'The war-engines, cyborg legions, combat constructs, and sacred military institutions of the Omnissiah.',
  },
  'Technology': {
    title: 'Sacred Technologies',
    lede:  'Revered artefacts and ancient systems — the holy grails that the Mechanicus hunts across the stars.',
  },
  'History': {
    title: 'Historical Events',
    lede:  'Key episodes that defined the Machine Cult across the long millennia of the Imperium.',
  },
}

// ---- Node model ------------------------------------------------------------

interface MechNode {
  id: string
  name: string
  epithet: string
  sublabel: string
  fields: { label: string; value: string }[]
  kicker: string
}

function forgeToNode(f: Forge): MechNode {
  return {
    id: f.id,
    name: f.name,
    epithet: f.epithet,
    sublabel: `SEG. ${f.segmentum.toUpperCase()}`,
    kicker: 'FORGE WORLD',
    fields: [
      { label: 'Titan Legion', value: f.titanLegion },
      { label: 'Primacy',      value: f.primacy },
      { label: 'Dogma',        value: f.dogma },
      { label: 'Segmentum',    value: f.segmentum },
    ],
  }
}

function entryToNode(e: MechEntry, kicker: string): MechNode {
  const fields = mechEntryFields(e)
  const sub    = fields[0]?.value ?? e.category
  return {
    id: e.id,
    name: e.title,
    epithet: e.epithet,
    sublabel: sub.toUpperCase(),
    kicker,
    fields: fields.slice(0, 4),
  }
}

// ---- Diagram labels ---------------------------------------------------------

/** The name and the sublabel of a node. */
function NodeLabel({ node, label }: { node: MechNode; label: DiagramNode['label'] }) {
  const name     = wrapLabel(node.name.toUpperCase(), label.nameChars, 2)
  const sublabel = wrapLabel(node.sublabel, label.sublabelChars, label.sublabelLines)
  const lift = label.grows === 'up'   ? (name.length - 1) * 17 + (sublabel.length - 1) * 13
             : label.grows === 'both' ? ((name.length - 1) * 17 + sublabel.length * 13 + 5) / 2
             : 0

  return (
    <g transform={`translate(${label.x} ${label.y - lift})`} textAnchor={label.anchor} dominantBaseline="middle">
      {name.map((line, i) => (
        <text key={i} y={i * 17}
          fontFamily="'Space Grotesk', sans-serif"
          fontWeight="600" fontSize="15" letterSpacing="1"
          fill="var(--mech-label)"
        >
          {line}
        </text>
      ))}
      {sublabel.map((line, i) => (
        <text key={i} y={name.length * 17 + 1 + i * 13}
          fontFamily="'JetBrains Mono', monospace"
          fontSize="10" letterSpacing="2"
          fill="var(--mech-label-dim)"
        >
          {line}
        </text>
      ))}
    </g>
  )
}

// ---- AdeptusMechanicusScreen -----------------------------------------------

interface ArchiveProps {
  forges: Forge[]
  entries: Record<MechCategory, MechEntry[]>
  onOpen: (id: string) => void
  tab: Tab
  onTabChange: (tab: Tab) => void
}

export default function AdeptusMechanicusScreen({ forges, entries, onOpen, tab, onTabChange }: ArchiveProps) {
  const [activeId, setActive] = useState<string | null>(null)
  const touch = useMediaQuery('(hover: none)')
  const phone = useMediaQuery('(max-width: 720px)')

  const nodes = useMemo<MechNode[]>(() => {
    if (tab === 'Forge Worlds') return forges.map(forgeToNode)
    return entries[tab].map(e => entryToNode(e, tab.toUpperCase()))
  }, [tab, forges, entries])

  // The last node stays active, so the pointer and Tab can reach the panel. A finger cannot hover: it starts on the first.
  const active = nodes.find(node => node.id === activeId) ?? (touch ? nodes[0] : null)

  const layout = useMemo(() => (phone ? chainLayout : ringLayout)(nodes.length), [phone, nodes.length])

  const meta = TAB_META[tab]

  return (
    <div className="view mechanicus-view">
      <div className="mech-header">
        <div className="mech-header-kicker">
          <span className="mech-cog-sm">⚙</span>
          <span>Archive · Adeptus Mechanicus</span>
        </div>
        <h1>{meta.title}</h1>
        <p className="mech-header-lede">{meta.lede}</p>
      </div>

      <nav className="mech-tabs">
        {TABS.map(t => (
          <button
            key={t}
            className={`mech-tab${tab === t ? ' active' : ''}`}
            onClick={() => onTabChange(t)}
          >
            {t}
          </button>
        ))}
      </nav>

      <div className="mech-stage">
          <svg className="mech-diagram" viewBox={layout.viewBox} preserveAspectRatio="xMidYMid meet">
            <defs>
              <radialGradient id="mech-bg" cx="50%" cy="50%" r="50%">
                <stop offset="0"   stopColor="var(--mech-glow)" stopOpacity="1" />
                <stop offset="0.7" stopColor="var(--mech-bg)"   stopOpacity="1" />
                <stop offset="1"   stopColor="var(--mech-bg)"   stopOpacity="1" />
              </radialGradient>
              <pattern id="mech-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="6" stroke="var(--mech-line)" strokeWidth="0.6" opacity="0.25" />
              </pattern>
            </defs>

            <g transform={`translate(${layout.core.x} ${layout.core.y}) scale(${layout.core.scale})`}>
              <circle r="380" fill="url(#mech-bg)" />
              <circle r="360" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.25" strokeDasharray="2 6" />
              <circle r="340" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.35" />
              <circle r="310" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.35" />
              <circle r="240" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.25" strokeDasharray="1 4" />
            </g>

            {layout.nodes.map(({ x, y, from }, i) => (
              <line key={i} x1={from.x} y1={from.y} x2={x} y2={y} stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.35" />
            ))}

            <g transform={`translate(${layout.core.x} ${layout.core.y}) scale(${layout.core.scale})`}>
              <g className="mech-cog-center">
                <MechanicalCog teeth={24} outer={170} inner={148} />
              </g>
            </g>

            {layout.nodes.map(({ x, y, spur, label }, i) => {
              const node     = nodes[i]
              const isActive = active === node
              return (
                <g key={node.id}
                  className={`mech-node ${isActive ? 'active' : ''}`}
                  transform={`translate(${x} ${y})`}
                  {...activatable(() => onOpen(node.id))}
                  onMouseEnter={() => setActive(node.id)}
                  onFocus={() => setActive(node.id)}
                >
                  <circle r="36" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.5" />
                  <circle r="40" fill="rgba(0,0,0,0.001)" />
                  <MechanicalCog teeth={10} outer={22} inner={18} small
                    cogFill={isActive ? 'var(--mech-line)' : 'var(--mech-cog)'}
                    innerFill={isActive ? 'var(--mech-cog-inner)' : 'var(--mech-bg)'} />
                  <line x1="0" y1="0" x2={spur.x} y2={spur.y}
                    stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.7" />
                  <NodeLabel node={node} label={label} />
                </g>
              )
            })}
          </svg>

          {active && (
            <div className="mech-focus">
              <div className="mech-focus-kicker">{active.kicker}</div>
              <h2>{active.name}</h2>
              <p className="mech-focus-epithet">"{active.epithet}"</p>
              {active.fields.length > 0 && (
                <div className="mech-focus-grid">
                  {active.fields.map(({ label, value }) => (
                    <div key={label}><span>{label}</span><b>{value}</b></div>
                  ))}
                </div>
              )}
              <button className="mech-focus-open" onClick={() => onOpen(active.id)}>
                Open Schematic ↗
              </button>
            </div>
          )}

          <div className="mech-hint">
            Hover a node · click to open the schematic
          </div>
        </div>
    </div>
  )
}
