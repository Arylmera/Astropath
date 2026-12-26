import type { Forge, MechCategory, MechEntry } from './types'
import { inIndexOrder } from './inIndexOrder'
import admechIndex from '../assets/admech/index.json'

type RawForge = Omit<Forge, 'name'> & { category: 'Forge World'; title: string }
type RawRecord = RawForge | MechEntry

const modules = import.meta.glob<RawRecord>(
  '../assets/admech/*.json',
  { eager: true, import: 'default' },
)

const records = inIndexOrder(modules, admechIndex.order)

const mechanicus: Forge[] = records
  .filter(m => m.category === 'Forge World')
  .map(({ title, ...forge }) => ({ ...forge, name: title }))

const mechCategories: Record<MechCategory, MechEntry[]> = {
  Organisation: [],
  Theology: [],
  Rank: [],
  Character: [],
  Military: [],
  Technology: [],
  History: [],
}

for (const m of records) {
  if (m.category !== 'Forge World') mechCategories[m.category]?.push(m)
}

export { mechCategories }
export default mechanicus
