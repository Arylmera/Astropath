interface CogProps {
  teeth: number
  outer: number
  inner: number
  small?: boolean
  cogFill?: string
  innerFill?: string
}

export default function MechanicalCog({ teeth, outer, inner, small, cogFill, innerFill }: CogProps) {
  const path: string[] = []
  const step      = (Math.PI * 2) / teeth
  const toothHalf = step * 0.26
  const tipShrink = 0.35

  for (let i = 0; i < teeth; i++) {
    const a      = i * step - Math.PI / 2
    const aBaseL = a - toothHalf
    const aBaseR = a + toothHalf
    const aTipL  = a - toothHalf * (1 - tipShrink)
    const aTipR  = a + toothHalf * (1 - tipShrink)

    const bl = [Math.cos(aBaseL) * inner, Math.sin(aBaseL) * inner]
    const tl = [Math.cos(aTipL)  * outer, Math.sin(aTipL)  * outer]
    const tr = [Math.cos(aTipR)  * outer, Math.sin(aTipR)  * outer]
    const br = [Math.cos(aBaseR) * inner, Math.sin(aBaseR) * inner]

    if (i === 0) path.push(`M${bl[0].toFixed(1)},${bl[1].toFixed(1)}`)
    else         path.push(`L${bl[0].toFixed(1)},${bl[1].toFixed(1)}`)
    path.push(`L${tl[0].toFixed(1)},${tl[1].toFixed(1)}`)
    path.push(`L${tr[0].toFixed(1)},${tr[1].toFixed(1)}`)
    path.push(`L${br[0].toFixed(1)},${br[1].toFixed(1)}`)

    const nextBaseL = (i + 1) * step - Math.PI / 2 - toothHalf
    const nx = Math.cos(nextBaseL) * inner
    const ny = Math.sin(nextBaseL) * inner
    path.push(`A${inner},${inner} 0 0 1 ${nx.toFixed(1)},${ny.toFixed(1)}`)
  }
  path.push('Z')

  const fill = cogFill  ?? 'var(--mech-cog)'
  const core = innerFill ?? 'var(--mech-cog-inner)'
  const line = 'var(--mech-line)'

  if (small) {
    return (
      <g>
        <path d={path.join(' ')} fill={fill} stroke={line} strokeWidth="1" />
        <circle r={outer * 0.55} fill={core} stroke={line} strokeWidth="0.75" />
        <circle r={outer * 0.22} fill={line} />
      </g>
    )
  }

  const boltR  = inner * 0.78
  const bolts  = 6
  const spokes = 6
  const hubR   = inner * 0.4

  return (
    <g>
      <path d={path.join(' ')} fill={fill} stroke={line} strokeWidth="1.5" />
      <circle r={inner}      fill="none" stroke={line} strokeWidth="0.5" opacity="0.5" />
      <circle r={inner - 10} fill="none" stroke={line} strokeWidth="0.5" opacity="0.35" />

      {Array.from({ length: bolts }, (_, i) => {
        const a = (i / bolts) * Math.PI * 2 + Math.PI / bolts
        const x = Math.cos(a) * boltR
        const y = Math.sin(a) * boltR
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="9"   fill={core} stroke={line} strokeWidth="0.75" />
            <circle cx={x} cy={y} r="3.5" fill={line} />
            <line x1={x - 5} y1={y}     x2={x + 5} y2={y}     stroke={core} strokeWidth="1" />
            <line x1={x}     y1={y - 5} x2={x}     y2={y + 5} stroke={core} strokeWidth="1" />
          </g>
        )
      })}

      <circle r={hubR + 18} fill={core} stroke={line} strokeWidth="0.75" />

      {Array.from({ length: spokes }, (_, i) => {
        const a  = (i / spokes) * Math.PI * 2
        const x1 = Math.cos(a) * (hubR + 2)
        const y1 = Math.sin(a) * (hubR + 2)
        const x2 = Math.cos(a) * (hubR + 16)
        const y2 = Math.sin(a) * (hubR + 16)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={line} strokeWidth="0.75" opacity="0.7" />
      })}

      <circle r={hubR}     fill="var(--mech-bg)" stroke={line} strokeWidth="1.2" />
      <circle r={hubR - 6} fill="none"           stroke={line} strokeWidth="0.5" opacity="0.5" />

      <g transform={`scale(${hubR / 52})`}>
        <path d="M -30 -10 a 30 32 0 1 1 60 0 v 22 l -10 8 h -10 l -4 8 h -10 l -4 -8 h -10 l -10 -8 z"
          fill="var(--mech-bg)" stroke={line} strokeWidth="1" />
        <g transform="translate(-12 -4)">
          <circle r="6"   fill={line} />
          <circle r="2.2" fill="var(--mech-bg)" />
          {Array.from({ length: 6 }, (_, k) => (
            <rect key={k} x="-1.2" y="-7" width="2.4" height="2"
              fill={line} transform={`rotate(${k * 60})`} />
          ))}
        </g>
        <g transform="translate(12 -4)">
          <circle r="5" fill={line} />
          <circle r="2" fill="var(--mech-bg)" />
        </g>
        <path d="M -30 6 q -18 8 -22 28 M 30 6 q 18 8 22 28"
          fill="none" stroke={line} strokeWidth="1" opacity="0.8" />
        <circle cx="-50" cy="32" r="2" fill={line} />
        <circle cx="50"  cy="32" r="2" fill={line} />
      </g>
    </g>
  )
}
