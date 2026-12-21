import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { Fragment, memo, useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { Deal, Stage } from '../../api/types'
import { STAGE_COLORS } from '../../components/Labels'
import { isSameCard } from '../../lib/board'
import { totals } from '../../lib/deals'
import { money, plural } from '../../lib/format'
import { Card } from './Card'

type ColumnProps = {
  stage: Stage
  deals: Deal[]
  /** The card being moved, if it's from this column. */
  movingId: number | null
  isLifted: boolean
  /** Where the moving card would land: above this card, at the bottom (null), or not in this column. */
  gapBefore: number | null | undefined
  onAdd: (stage: Stage) => void
  onGripKey: (event: KeyboardEvent, deal: Deal) => void
  onGripBlur: () => void
}

export const Column = memo(function Column({
  stage,
  deals,
  movingId,
  isLifted,
  gapBefore,
  onAdd,
  onGripKey,
  onGripBlur,
}: ColumnProps) {
  const { solid, tint } = STAGE_COLORS[stage]
  const { count, value, expected } = totals(deals)
  const name = `${stage}-column`
  return (
    <section
      data-stage={stage}
      aria-labelledby={name}
      className={`flex min-h-0 min-w-0 flex-col rounded-t-[14px] ${tint}`}
    >
      <header className={`rounded-panel p-3 ${solid}`}>
        <div className="flex items-center justify-between">
          <h2 id={name} className="leading-[1.3]">
            {stage}
          </h2>
          <button
            type="button"
            aria-label={`Add deal to ${stage}`}
            onClick={() => onAdd(stage)}
            className="rounded-label p-[3px] hover:bg-surface/25 focus-visible:outline-current"
          >
            <Plus size={16} strokeWidth={2.2} aria-hidden />
          </button>
        </div>
        <p className="num mt-0.5 text-[18px] leading-[1.45] font-semibold tracking-[-0.05em] break-words">
          {money(value)}
        </p>
        <p className="text-small">{plural(count, 'deal')}</p>
        <p className="text-small">
          <span className="num">{money(expected)}</span> expected
        </p>
      </header>
      {/* The cards inside can be reached by keyboard, so this doesn't need to be. */}
      <div tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
        <DropList stage={stage}>
          {deals.map((deal) => (
            <Fragment key={deal.id}>
              {gapBefore === deal.id && <Gap follow={isLifted} />}
              <Card
                deal={deal}
                isMoving={movingId === deal.id}
                isLifted={isLifted && movingId === deal.id}
                onGripKey={onGripKey}
                onGripBlur={onGripBlur}
              />
            </Fragment>
          ))}
          {gapBefore === null && <Gap follow={isLifted} />}
        </DropList>
      </div>
    </section>
  )
}, isUnchanged)

/** A move makes new lists for all six columns, but only the ones whose deals changed need redrawing. */
function isUnchanged(before: ColumnProps, after: ColumnProps) {
  const { deals: old, ...rest } = before
  return (
    (Object.keys(rest) as (keyof typeof rest)[]).every((key) => before[key] === after[key]) &&
    old.length === after.deals.length &&
    old.every((deal, index) => isSameCard(deal, after.deals[index]!))
  )
}

/**
 * Lets a long column scroll while a card is held near its edge. It's apart from the column so that a
 * drag starting redraws only this, and not every card.
 */
function DropList({ stage, children }: { stage: Stage; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: stage })
  return (
    <ul ref={setNodeRef} aria-label={`${stage} deals`} className="flex min-h-full flex-col gap-2 p-2 pb-5">
      {children}
    </ul>
  )
}

/** Shows where the card will land. */
function Gap({ follow }: { follow: boolean }) {
  const gap = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (follow) gap.current?.scrollIntoView({ block: 'nearest' })
  })
  return <li ref={gap} role="presentation" data-gap className="bg-info/16 rounded-control h-12 flex-none" />
}
