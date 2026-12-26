import type { Primarch } from '@/data/types'

interface Point { x: number; y: number }

export interface Node extends Point {
  p: Primarch
  /** The side of the dot on which the name stands. */
  label: 'left' | 'right'
  labelDY?: number
  /** Where the line to this node starts. */
  from: Point
}

export interface GalaxyLayout {
  width: number
  height: number
  core: Point
  orbits: number[]
  nodes: Node[]
}

const WIDTH = 1200, HEIGHT = 700
const cx = 640, cy = 350
const r1 = 160, r2 = 300

/** Stars at a place from 0 to 1 in both directions. */
export function generateStars(): { x: number; y: number; r: number; o: number }[] {
  const arr: { x: number; y: number; r: number; o: number }[] = []
  let seed = 42
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  for (let i = 0; i < 120; i++) {
    arr.push({ x: rand(), y: rand(), r: rand() * 0.8 + 0.2, o: rand() * 0.5 + 0.2 })
  }
  return arr
}

export function interleaveByAllegiance(primarchs: Primarch[]): Primarch[] {
  const loyal   = primarchs.filter(p => p.allegiance === 'Loyalist')
  const traitor = primarchs.filter(p => p.allegiance === 'Traitor')
  const out: Primarch[] = []
  const n = Math.max(loyal.length, traitor.length)
  for (let i = 0; i < n; i++) {
    if (loyal[i])   out.push(loyal[i])
    if (traitor[i]) out.push(traitor[i])
  }
  return out
}

/** Two rings of nodes around the core. */
export function ringLayout(ordered: Primarch[]): GalaxyLayout {
  const inner = ordered.slice(0, 5)
  const outer = ordered.slice(5)
  const core = { x: cx, y: cy }
  const nodes: Node[] = []
  const place = (p: Primarch, angle: number, r: number) => {
    const x = cx + Math.cos(angle) * r
    nodes.push({ p, x, y: cy + Math.sin(angle) * r, label: x > cx ? 'right' : 'left', from: core })
  }

  inner.forEach((p, i) => {
    place(p, (i / inner.length) * Math.PI * 2 - Math.PI / 2 + 0.3, r1)
  })
  outer.forEach((p, i) => {
    place(p, (i / outer.length) * Math.PI * 2 - Math.PI / 2 - 0.1, r2)
  })

  // A name of the inner ring that would run into a dot of the outer one goes above that dot.
  const LABEL_REACH = 190, LABEL_CLEARANCE = 28
  const outerNodes = nodes.slice(inner.length)
  for (const node of nodes.slice(0, inner.length)) {
    const dot = outerNodes.find(({ x, y, label }) =>
      label === node.label && Math.abs(x - node.x) < LABEL_REACH && Math.abs(y - node.y) < LABEL_CLEARANCE)
    if (dot) node.labelDY = dot.y - LABEL_CLEARANCE - node.y
  }

  const MIN_DY = 34
  ;(['left', 'right'] as const).forEach(side => {
    const same = nodes.filter(n => n.label === side).sort((a, b) => a.y - b.y)
    for (let k = 1; k < same.length; k++) {
      const prev = same[k - 1]
      const cur  = same[k]
      const prevY = prev.y + (prev.labelDY ?? 0)
      const curY  = cur.y  + (cur.labelDY  ?? 0)
      if (curY - prevY < MIN_DY) {
        cur.labelDY = (cur.labelDY ?? 0) + (MIN_DY - (curY - prevY))
      }
    }
  })
  return { width: WIDTH, height: HEIGHT, core, orbits: [r1, r2, r2 + 50], nodes }
}

/** For a phone: two columns under the core, wide enough for names that a reader can read. */
export function columnLayout(ordered: Primarch[]): GalaxyLayout {
  const width = 360, edge = 20, top = 236, step = 46
  const core = { x: width / 2, y: 96 }
  const nodes = ordered.map((p, i): Node => {
    const left = i % 2 === 0
    const x = left ? edge : width - edge
    const y = top + Math.floor(i / 2) * step
    return { p, x, y, label: left ? 'right' : 'left', from: i < 2 ? core : { x, y: y - step } }
  })
  return { width, height: top + Math.ceil(ordered.length / 2) * step, core, orbits: [], nodes }
}
