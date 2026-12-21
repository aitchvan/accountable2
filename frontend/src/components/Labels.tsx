import type { ReactNode } from 'react'
import type { Deal, Stage, Status } from '../api/types'
import { plural } from '../lib/format'

const STAGE_LOOKS: Record<Stage, string> = {
  New: 'bg-primary-tint text-primary-dark',
  Qualified: 'bg-secondary-tint text-secondary-dark',
  Proposal: 'bg-tertiary-tint text-tertiary-dark',
  Negotiation: 'bg-info-tint text-info-dark',
  Won: 'bg-ink text-ink-inverse',
  Lost: 'bg-page text-ink-soft',
}

/** A stage's solid color with readable text on it, and its tint, for the board and dashboard. */
export const STAGE_COLORS: Record<Stage, { solid: string; tint: string; fill: string; faint: string }> = {
  New: {
    solid: 'bg-primary text-ink-on-bright',
    tint: 'bg-primary-tint',
    fill: 'var(--color-primary)',
    faint: 'var(--color-primary-tint)',
  },
  Qualified: {
    solid: 'bg-secondary text-ink-on-bright',
    tint: 'bg-secondary-tint',
    fill: 'var(--color-secondary)',
    faint: 'var(--color-secondary-tint)',
  },
  Proposal: {
    solid: 'bg-tertiary text-ink-on-bright',
    tint: 'bg-tertiary-tint',
    fill: 'var(--color-tertiary)',
    faint: 'var(--color-tertiary-tint)',
  },
  // Small text needs more contrast than the base Cerulean gives.
  Negotiation: {
    solid: 'bg-info-dark text-ink-inverse',
    tint: 'bg-info-tint',
    fill: 'var(--color-info)',
    faint: 'var(--color-info-tint)',
  },
  Won: {
    solid: 'bg-ink text-ink-inverse',
    tint: 'bg-won-tint',
    fill: 'var(--color-ink)',
    faint: 'var(--color-won-tint)',
  },
  Lost: { solid: 'bg-lost text-ink', tint: 'bg-lost-tint', fill: 'var(--color-lost)', faint: 'var(--color-lost-tint)' },
}

const STATUS_LOOKS: Record<Status, string> = {
  Lead: 'bg-info-tint text-info-dark',
  Qualified: 'bg-secondary-tint text-secondary-dark',
  Customer: 'bg-primary-tint text-primary-dark',
}

export const Label = ({ look, children }: { look: string; children: ReactNode }) => (
  <span
    className={`rounded-label text-small inline-block px-[7px] py-[5px] leading-none font-semibold whitespace-nowrap ${look}`}
  >
    {children}
  </span>
)

export const StageLabel = ({ stage }: { stage: Stage }) => <Label look={STAGE_LOOKS[stage]}>{stage}</Label>
export const StatusLabel = ({ status }: { status: Status }) => <Label look={STATUS_LOOKS[status]}>{status}</Label>
export const AlertLabel = ({ children }: { children: ReactNode }) => (
  <Label look="bg-alert-tint text-alert-dark">{children}</Label>
)
export const TodayLabel = () => <Label look="bg-secondary-tint text-secondary-dark">Today</Label>

export const lateText = (deal: Deal) => (deal.is_late ? `Late ${plural(deal.days_late, 'day')}` : '')
export const LateLabel = ({ deal }: { deal: Deal }) => (deal.is_late ? <AlertLabel>{lateText(deal)}</AlertLabel> : null)
