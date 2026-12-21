import type { Deal, Stage, Status } from '../api/types'
import { daysBetween, todayDate } from './format'

// The frontend's only copy of the backend's stage rules (backend/services/stages.py). It's for
// previews, in forms and right after a drop. The server's answer always replaces it.

export const STAGES: Stage[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']
export const OPEN_STAGES = STAGES.slice(0, 4)
export const STATUSES: Status[] = ['Lead', 'Qualified', 'Customer']

export const USUAL_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
}

export const isClosed = (stage: Stage) => stage === 'Won' || stage === 'Lost'

/** A deal as it will be once it reaches a stage. */
export function enterStage(deal: Deal, stage: Stage, today = todayDate()): Deal {
  if (deal.stage === stage) return deal
  const probability = USUAL_PROBABILITY[stage]
  const close_date = isClosed(stage) ? today : deal.close_date
  const days_late = !isClosed(stage) && close_date ? Math.max(0, daysBetween(close_date, today)) : 0
  return {
    ...deal,
    stage,
    probability,
    close_date,
    days_late,
    is_late: days_late > 0,
    expected_cents: (deal.value_cents * probability) / 100,
  }
}

export type Totals = { count: number; value: number; expected: number }

/** Adds up exactly, as whole numbers, and divides last. */
export function totals(deals: Deal[]): Totals {
  let value = 0
  let expected = 0
  for (const deal of deals) {
    value += deal.value_cents
    expected += deal.value_cents * deal.probability
  }
  return { count: deals.length, value, expected: expected / 100 }
}
