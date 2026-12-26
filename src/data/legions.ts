import type { Allegiance } from './types/Allegiance'
import type { Chapter, Legion } from './types'
import { inIndexOrder } from './inIndexOrder'
import spaceMarinesIndex from '../assets/space-marines/index.json'

type RawLegion = {
  id: string
  founding: string
  legionNumber: string | null
  primarchId?: string
  primarch: string | null
  allegiance: Allegiance
  title: string
  name?: string
  homeworld: string
  colors: string[]
  colorsString?: string
  battleCry?: string
  motto?: string
  strength?: string
  image?: string
  lore?: string[]
  source?: string
}

const modules = import.meta.glob<RawLegion>(
  '../assets/space-marines/*.json',
  { eager: true, import: 'default' },
)

type LegionRecord = RawLegion & Required<Pick<RawLegion, 'primarchId' | 'lore'>>

const records = inIndexOrder(modules, spaceMarinesIndex.order)

const legions: Legion[] = records
  .filter((m): m is LegionRecord => Boolean(m.primarchId && m.lore))
  .map(m => ({
    id:         m.id,
    num:        m.legionNumber ?? '—',
    name:       m.name ?? m.title,
    motto:      m.motto ?? m.battleCry ?? '',
    primarchId: m.primarchId,
    primarch:   m.primarch ?? '',
    homeworld:  m.homeworld,
    allegiance: m.allegiance,
    founding:   m.founding,
    colors:     m.colorsString ?? m.colors.join(' & '),
    strength:   m.strength ?? '',
    ...(m.source ? { source: m.source } : {}),
    ...(m.image  ? { image:  m.image  } : {}),
    lore:       m.lore,
  }))

// The later chapters have no primarch of their own, so no Legion file.
export const chapters: Chapter[] = records
  .filter(m => !m.primarchId)
  .map(m => ({
    id:         m.id,
    name:       m.name ?? m.title,
    // The source writes an unknown battle cry in French.
    battleCry:  m.battleCry === 'Inconnu' ? '' : m.battleCry ?? '',
    primarch:   m.primarch ?? 'Unknown',
    founding:   m.founding,
    allegiance: m.allegiance,
  }))

export default legions
