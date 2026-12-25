interface Props {
  kicker: string
  name: string
  arrow?: string
  className?: string
  onOpen: () => void
}

/** Banner of a lexicon page that opens a linked file. */
export default function RecordLink({ kicker, name, arrow = 'Open record →', className = 'lore-link', onOpen }: Props) {
  return (
    <div
      className={`lexicon-links ${className}`}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onOpen()}
    >
      <div className="lexicon-links-l">
        <div className="lexicon-links-kicker">{kicker}</div>
        <div className="lexicon-links-name">{name}</div>
      </div>
      <div className="lexicon-links-arrow">{arrow}</div>
    </div>
  )
}
