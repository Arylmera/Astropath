import type { Order } from '@/data/types'
import { formatFileId, withoutArticle } from '@/lib/lexicon'
import Lexicon from '@/components/shared/Lexicon'
import RecordLink from '@/components/shared/RecordLink'
import StainedGlass from './StainedGlass'

interface Props {
  order: Order
  onBack: () => void
  /** Absent when the order has no archive record; the page then shows its whole lore. */
  onOpenRecord?: () => void
}

export default function OrderLexicon({ order, onBack, onOpenRecord }: Props) {
  const [halo, gold, stroke] = order.glass

  return (
    <Lexicon
      variant="order"
      portrait={<StainedGlass icon={order.icon} halo={halo} gold={gold} stroke={stroke} />}
      portraitClass="order-portrait"
      meta={[
        `ORDER MILITANT · ${order.matriarch.toUpperCase()}`,
        order.convent.toUpperCase(),
        `FILE · ${formatFileId(order.id)}`,
      ]}
      roman="✚"
      romanClass="order-roman"
      backLabel="Orders Militant"
      onBack={onBack}
      kicker={<>
        <span className="lexicon-kicker-num">Order Militant</span>
        <span>·</span>
        <span>Founded {order.founded}</span>
      </>}
      name={order.name}
      epithet={order.epithet}
      chips={[
        { label: 'Matriarch', value: order.matriarch },
        { label: 'Convent',   value: order.convent },
        { label: 'Parish',    value: order.parish },
        { label: 'Colours',   value: order.colors },
      ]}
      lore={onOpenRecord ? order.lore.slice(0, 1) : order.lore}
    >
      {onOpenRecord && (
        <RecordLink
          kicker={`Full Archive Record · ORDER MILITANT · ${order.convent.toUpperCase()}`}
          name={`Read the complete file on ${withoutArticle(order.name)}`}
          onOpen={onOpenRecord}
        />
      )}
    </Lexicon>
  )
}
