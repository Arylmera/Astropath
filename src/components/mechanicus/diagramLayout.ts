interface Point { x: number; y: number }

export interface DiagramNode extends Point {
  /** Where the line to this node starts. */
  from: Point
  /** The end of the short line from the cog to its name, seen from the node. */
  spur: Point
  label: Point & { anchor: 'start' | 'middle' | 'end'; grows: 'down' | 'up' | 'both'; nameChars: number; sublabelChars: number; sublabelLines: number }
}

export interface DiagramLayout {
  viewBox: string
  /** The place and the scale of the great cog. */
  core: Point & { scale: number }
  nodes: DiagramNode[]
}

/** Half the width of the ring diagram; its height is 900. */
const HALF_WIDTH = 560

/** The nodes in a ring around the great cog. */
export function ringLayout(count: number): DiagramLayout {
  const nodes = Array.from({ length: count }, (_, i): DiagramNode => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const at = (r: number) => ({ x: cos * r, y: sin * r })
    const anchor = cos > 0.2 ? 'start' : cos < -0.2 ? 'end' : 'middle'
    const room   = anchor === 'middle' ? 240 : HALF_WIDTH - Math.abs(at(310 + 70).x)
    return {
      ...at(310),
      from: at(160),
      spur: at(56),
      label: {
        ...at(70), anchor,
        // Over the top node, more lines grow up, away from its cog.
        grows: anchor === 'middle' && sin < 0 ? 'up' : 'down',
        nameChars: Math.floor(room / 11.5), sublabelChars: Math.floor(room / 8), sublabelLines: 2,
      },
    }
  })
  return { viewBox: `${-HALF_WIDTH} -450 ${HALF_WIDTH * 2} 900`, core: { x: 0, y: 0, scale: 1 }, nodes }
}

/** For a phone: a chain of nodes under the great cog, each with its name beside it. */
export function chainLayout(count: number): DiagramLayout {
  const width = 320, x = 42, top = 226, step = 88
  const core = { x: width / 2, y: 86, scale: 0.45 }
  const nodes = Array.from({ length: count }, (_, i): DiagramNode => ({
    x, y: top + i * step,
    from: i === 0 ? core : { x, y: top + (i - 1) * step },
    spur: { x: 42, y: 0 },
    label: { x: 50, y: 0, anchor: 'start', grows: 'both', nameChars: 20, sublabelChars: 28, sublabelLines: 4 },
  }))
  return { viewBox: `0 0 ${width} ${top + (count - 1) * step + 50}`, core, nodes }
}
