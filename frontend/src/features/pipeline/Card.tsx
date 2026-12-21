import { GripVertical } from 'lucide-react'
import { memo, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import type { Deal } from '../../api/types'
import { LateLabel } from '../../components/Labels'
import { isSameCard } from '../../lib/board'
import { formatDate, money } from '../../lib/format'

/** What a card says, which is also what's drawn under the mouse while dragging. */
export const CardContent = memo(function CardContent({ deal, isFloating }: { deal: Deal; isFloating?: boolean }) {
  return (
    <>
      <p className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="num min-w-0 text-[15px] font-semibold break-words">{money(deal.value_cents)}</span>
        <span className="num text-small text-ink-soft">{deal.probability}%</span>
      </p>
      {isFloating ? (
        <p className="leading-[1.3] font-semibold break-words">{deal.name}</p>
      ) : (
        // The link covers the whole card.
        <Link
          to={`/deals/${deal.id}`}
          draggable={false}
          className="block leading-[1.3] font-semibold break-words after:absolute after:inset-0 after:rounded-[10px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-info"
        >
          {deal.name}
        </Link>
      )}
      {deal.organization_name && <p className="text-small text-ink-soft break-words">{deal.organization_name}</p>}
      {deal.close_date && <p className="num text-small mt-2">{formatDate(deal.close_date)}</p>}
      {deal.is_late && (
        <p className="mt-2">
          <LateLabel deal={deal} />
        </p>
      )}
    </>
  )
})

export const cardLook = 'bg-surface rounded-[10px] p-3 relative group'

type CardProps = {
  deal: Deal
  isMoving: boolean
  isLifted: boolean
  onGripKey: (event: KeyboardEvent, deal: Deal) => void
  onGripBlur: () => void
}

export const Card = memo(function Card({ deal, isMoving, isLifted, onGripKey, onGripBlur }: CardProps) {
  return (
    <li
      data-deal={deal.id}
      className={`${cardLook} shadow-panel cursor-grab ${isMoving ? 'opacity-40' : ''}`}
    >
      <CardContent deal={deal} />
      {/* The mouse can drag the whole card. The grip is how the keyboard does it. */}
      <button
        type="button"
        data-grip={deal.id}
        aria-label={`Move ${deal.name}`}
        aria-describedby="move-help"
        aria-pressed={isLifted}
        onKeyDown={(event) => onGripKey(event, deal)}
        onBlur={onGripBlur}
        className="text-ink-soft bg-surface absolute right-1.5 bottom-2 cursor-grab! rounded p-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <GripVertical size={15} aria-hidden />
      </button>
    </li>
  )
}, isUnchanged)

function isUnchanged({ deal: before, ...old }: CardProps, { deal: after, ...next }: CardProps) {
  return isSameCard(before, after) && (Object.keys(old) as (keyof typeof old)[]).every((key) => old[key] === next[key])
}
