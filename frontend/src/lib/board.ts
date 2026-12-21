import type { Deal, Stage } from '../api/types'
import { STAGES, enterStage } from './deals'
import { todayDate } from './format'

/** Puts a card above `before_id` in a column, or at the bottom when that's null. */
export type Move = { id: number; stage: Stage; before_id: number | null }

export type Columns = Record<Stage, Deal[]>

export function toColumns(deals: Deal[]): Columns {
  const columns = Object.fromEntries(STAGES.map((stage) => [stage, [] as Deal[]])) as Columns
  for (const deal of deals) columns[deal.stage].push(deal)
  for (const stage of STAGES) columns[stage].sort((a, b) => a.position - b.position || a.id - b.id)
  return columns
}

/** The deals as they'll be once a move is saved. Applying the same move twice changes nothing more. */
export function applyMove(deals: Deal[], move: Move, today = todayDate()): Deal[] {
  const moving = deals.find((deal) => deal.id === move.id)
  if (!moving) return deals
  const column = toColumns(deals)[move.stage].filter((deal) => deal.id !== move.id)
  const place = column.findIndex((deal) => deal.id === move.before_id)
  column.splice(place === -1 ? column.length : place, 0, enterStage(moving, move.stage, today))
  const placed = new Map(
    column.map((deal, position) => [deal.id, deal.position === position ? deal : { ...deal, position }]),
  )
  return deals.map((deal) => placed.get(deal.id) ?? deal)
}

/**
 * Whether two versions of a deal make the same card. A move renumbers every card below it, and drawing
 * those again when only their numbers changed is what makes a drop slow with hundreds of deals.
 */
export const isSameCard = (a: Deal, b: Deal) =>
  a === b || (Object.keys(a) as (keyof Deal)[]).every((key) => key === 'position' || a[key] === b[key])
