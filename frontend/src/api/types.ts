// The shapes in backend/schemas.py.

export type Stage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost'
export type Status = 'Lead' | 'Qualified' | 'Customer'
export type ActivityType = 'Note' | 'Call' | 'Email'

/** Who added a record and who last changed it (U9). Names are null for sample data (U12). */
export type Attribution = {
  created_at: string
  updated_at: string | null
  added_by: string | null
  changed_by: string | null
}

export type Organization = Attribution & {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  open_deal_count: number
  open_value_cents: number
}

export type Contact = Attribution & {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: Status
  organization_id: number | null
  organization_name: string | null
}

export type Deal = Attribution & {
  id: number
  name: string
  stage: Stage
  value_cents: number
  probability: number
  expected_cents: number
  close_date: string | null
  position: number
  is_late: boolean
  days_late: number
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
}

export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] }
export type ContactDetail = Contact & { deals: Deal[] }

export type RecordLink = { id: number; name: string }

type EntryBase = { id: number; at: string; contact: RecordLink | null; deal: RecordLink | null }
export type ActivityEntry = EntryBase & {
  kind: 'activity'
  type: ActivityType
  description: string | null
  follow_up_date: string | null
  done: boolean
  days_overdue: number
  /** Who logged the activity (A7). */
  added_by: string | null
  changed_by: string | null
}
export type StageChangeEntry = EntryBase & { kind: 'stage_change'; from_stage: Stage; to_stage: Stage }
export type TimelineEntry = ActivityEntry | StageChangeEntry

export type DeleteImpact = { contacts: number; deals: number; activities: number; stage_changes: number }

export type FunnelStage = { stage: Stage; value_cents: number; count: number }
export type StageFigures = FunnelStage & { expected_cents: number }
export type MonthFigures = { month: string; won_cents: number; won_count: number }

export type Dashboard = {
  today: string
  has_records: boolean
  headline: {
    open_cents: number
    open_count: number
    late_count: number
    expected_cents: number
    won_this_month_cents: number
    won_this_month_count: number
    won_last_month_cents: number
    won_last_month_count: number
  }
  months: MonthFigures[]
  open_stages: StageFigures[]
  funnel: FunnelStage[]
  follow_ups: ActivityEntry[]
  recent: TimelineEntry[]
}

export type RecordKind = 'organization' | 'contact' | 'deal'
export type RecordOf = { organization: Organization; contact: Contact; deal: Deal }
export type DetailOf = { organization: OrganizationDetail; contact: ContactDetail; deal: Deal }
