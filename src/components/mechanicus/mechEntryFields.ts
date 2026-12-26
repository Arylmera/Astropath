import type { MechEntry } from '@/data/types'

type OptionalField =
  | 'founded' | 'tier' | 'period' | 'homeworld' | 'allegiance' | 'aspect'
  | 'worship' | 'dogma' | 'colors' | 'strength' | 'specialty' | 'status'

const FIELD_LABELS: [OptionalField, string][] = [
  ['founded',    'Founded'],
  ['tier',       'Tier'],
  ['period',     'Period'],
  ['homeworld',  'Homeworld'],
  ['allegiance', 'Allegiance'],
  ['aspect',     'Aspect'],
  ['worship',    'Worship'],
  ['dogma',      'Dogma'],
  ['colors',     'Colors'],
  ['strength',   'Strength'],
  ['specialty',  'Specialty'],
  ['status',     'Status'],
]

/** The filled optional fields of an entry, labelled, in display order. */
export function mechEntryFields(entry: MechEntry): { label: string; value: string }[] {
  return FIELD_LABELS.flatMap(([key, label]) => {
    const value = entry[key]
    return value ? [{ label, value }] : []
  })
}
