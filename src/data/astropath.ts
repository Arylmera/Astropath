import type { AstropathData } from './types'
import primarchs from './primarchs'
import legions, { chapters } from './legions'
import mechanicus, { mechCategories } from './mechanicus'
import sororitas from './sororitas'

const DATA: AstropathData = { primarchs, legions, chapters, mechanicus, mechCategories, sororitas }

export default DATA
