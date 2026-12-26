import type { Primarch } from './Primarch'
import type { Legion } from './Legion'
import type { Chapter } from './Chapter'
import type { Forge } from './Forge'
import type { MechEntry, MechCategory } from './MechEntry'
import type { Order } from './Order'

export interface AstropathData {
  primarchs: Primarch[]
  legions: Legion[]
  chapters: Chapter[]
  mechanicus: Forge[]
  mechCategories: Record<MechCategory, MechEntry[]>
  sororitas: Order[]
}
