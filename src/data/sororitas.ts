import type { Order } from './types'
import { inIndexOrder } from './inIndexOrder'
import sororitasIndex from '../assets/sororitas/index.json'

type RawOrder = {
  id: string
  category: string
  title: string
  name: string
  matriarch: string
  epithet: string
  convent: string
  founded: string
  parish: string
  dogma: string
  colors: string
  icon: string
  glass: [string, string, string]
  lore: string[]
}

const modules = import.meta.glob<RawOrder>(
  '../assets/sororitas/order-*.json',
  { eager: true, import: 'default' },
)

const sororitas: Order[] = inIndexOrder(modules, sororitasIndex.order)
  .filter(m => m.category === 'order-militant')
  .map(m => ({
    id:        m.id.replace(/^order-/, ''),
    name:      m.name,
    epithet:   m.epithet,
    matriarch: m.matriarch,
    convent:   m.convent,
    founded:   m.founded,
    parish:    m.parish,
    dogma:     m.dogma,
    colors:    m.colors,
    icon:      m.icon,
    glass:     m.glass,
    lore:      m.lore,
  }))

export default sororitas
