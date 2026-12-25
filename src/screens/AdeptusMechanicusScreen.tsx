import { useState, useMemo } from 'react'
import type { Forge } from '@/data/types'
import type { MechEntry, MechCategory } from '@/data/types/MechEntry'
import { TABS, type Tab } from '@/screens/mechTabs'
import MechanicalCog from '@/components/mechanicus/MechanicalCog'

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
  fields: [string, string][]
  kicker: string
}

function entryFields(e: MechEntry): [string, string][] {
  const pairs: [string, string][] = []
  if (e.founded)    pairs.push(['Founded',    e.founded])
  if (e.tier)       pairs.push(['Tier',       e.tier])
  if (e.period)     pairs.push(['Period',     e.period])
  if (e.homeworld)  pairs.push(['Homeworld',  e.homeworld])
  if (e.allegiance) pairs.push(['Allegiance', e.allegiance])
  if (e.aspect)     pairs.push(['Aspect',     e.aspect])
  if (e.worship)    pairs.push(['Worship',    e.worship])
  if (e.dogma)      pairs.push(['Dogma',      e.dogma])
  if (e.colors)     pairs.push(['Colors',     e.colors])
  if (e.strength)   pairs.push(['Strength',   e.strength])
  if (e.specialty)  pairs.push(['Specialty',  e.specialty])
  if (e.status)     pairs.push(['Status',     e.status])
  return pairs
}

function forgeToNode(f: Forge): MechNode {
  return {
    id: f.id,
    name: f.name,
    epithet: f.epithet,
    sublabel: `SEG. ${f.segmentum.toUpperCase()}`,
    kicker: 'FORGE WORLD',
    fields: [
      ['Titan Legion', f.titanLegion],
      ['Primacy',      f.primacy],
      ['Dogma',        f.dogma],
      ['Segmentum',    f.segmentum],
    ],
  }
}

function entryToNode(e: MechEntry, kicker: string): MechNode {
  const fields = entryFields(e)
  const sub    = fields[0]?.[1] ?? e.category
  return {
    id: e.id,
    name: e.title,
    epithet: e.epithet,
    sublabel: sub.toUpperCase(),
    kicker,
    fields: fields.slice(0, 4),
  }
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
  const [hoverId, setHover] = useState<string | null>(null)

  const nodes = useMemo<MechNode[]>(() => {
    if (tab === 'Forge Worlds') return forges.map(forgeToNode)
    return entries[tab].map(e => entryToNode(e, tab.toUpperCase()))
  }, [tab, forges, entries])

  const hovered = useMemo(() => nodes.find(node => node.id === hoverId) ?? null, [hoverId, nodes])

  const n = nodes.length
  const R = 310

  const positions = useMemo(() => nodes.map((node, i) => {
    const a = (i / Math.max(n, 1)) * Math.PI * 2 - Math.PI / 2
    return { id: node.id, x: Math.cos(a) * R, y: Math.sin(a) * R, a }
  }), [nodes, n])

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
          <svg className="mech-diagram" viewBox="-500 -450 1000 900" preserveAspectRatio="xMidYMid meet">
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

            <circle r="380" fill="url(#mech-bg)" />
            <circle r="360" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.25" strokeDasharray="2 6" />
            <circle r="340" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.35" />
            <circle r="310" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.35" />
            <circle r="240" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.25" strokeDasharray="1 4" />

            {Array.from({ length: n }, (_, i) => {
              const a = (i / n) * Math.PI * 2 - Math.PI / 2
              return (
                <line key={i}
                  x1={Math.cos(a) * 160} y1={Math.sin(a) * 160}
                  x2={Math.cos(a) * 310} y2={Math.sin(a) * 310}
                  stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.35" />
              )
            })}

            <g className="mech-cog-center">
              <MechanicalCog teeth={24} outer={170} inner={148} />
            </g>

            {positions.map((pos, i) => {
              const node    = nodes[i]
              const isHover = hoverId === node.id
              return (
                <g key={node.id}
                  className={`mech-node ${isHover ? 'hover' : ''}`}
                  transform={`translate(${pos.x} ${pos.y})`}
                  role="button"
                  tabIndex={0}
                  onMouseEnter={() => setHover(node.id)}
                  onMouseLeave={() => setHover(h => h === node.id ? null : h)}
                  onFocus={() => setHover(node.id)}
                  onBlur={() => setHover(h => h === node.id ? null : h)}
                  onClick={() => onOpen(node.id)}
                  onKeyDown={e => e.key === 'Enter' && onOpen(node.id)}
                >
                  <circle r="36" fill="none" stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.5" />
                  <circle r="40" fill="rgba(0,0,0,0.001)" />
                  <MechanicalCog teeth={10} outer={22} inner={18} small
                    cogFill={isHover ? 'var(--mech-line)' : 'var(--mech-cog)'}
                    innerFill={isHover ? 'var(--mech-cog-inner)' : 'var(--mech-bg)'} />
                  <line x1="0" y1="0"
                    x2={Math.cos(pos.a) * 56} y2={Math.sin(pos.a) * 56}
                    stroke="var(--mech-line)" strokeWidth="0.5" opacity="0.7" />
                  <g transform={`translate(${Math.cos(pos.a) * 70} ${Math.sin(pos.a) * 70})`}>
                    <text
                      textAnchor={Math.cos(pos.a) > 0.2 ? 'start' : Math.cos(pos.a) < -0.2 ? 'end' : 'middle'}
                      dominantBaseline="middle"
                      fontFamily="'Space Grotesk', sans-serif"
                      fontWeight="600" fontSize="15" letterSpacing="1"
                      fill="var(--mech-label)"
                    >
                      {node.name.toUpperCase()}
                    </text>
                    <text
                      textAnchor={Math.cos(pos.a) > 0.2 ? 'start' : Math.cos(pos.a) < -0.2 ? 'end' : 'middle'}
                      dominantBaseline="middle" dy="18"
                      fontFamily="'JetBrains Mono', monospace"
                      fontSize="10" letterSpacing="2"
                      fill="var(--mech-label-dim)"
                    >
                      {node.sublabel}
                    </text>
                  </g>
                </g>
              )
            })}
          </svg>

          {hovered && (
            <div className="mech-focus show">
              <div className="mech-focus-kicker">{hovered.kicker}</div>
              <h2>{hovered.name}</h2>
              <p className="mech-focus-epithet">"{hovered.epithet}"</p>
              {hovered.fields.length > 0 && (
                <div className="mech-focus-grid">
                  {hovered.fields.map(([k, v]) => (
                    <div key={k}><span>{k}</span><b>{v}</b></div>
                  ))}
                </div>
              )}
              <button className="mech-focus-open" onClick={() => onOpen(hovered.id)}>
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
