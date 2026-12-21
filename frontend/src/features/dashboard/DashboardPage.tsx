import { Plus } from 'lucide-react'
import { useDashboard } from '../../api/queries'
import type { Dashboard } from '../../api/types'
import { Button } from '../../components/Button'
import { Page } from '../../components/Frame'
import { useRecordForms } from '../../components/RecordForms'
import { Panel } from '../../components/RecordPage'
import { LoadError, Loading } from '../../components/States'
import { longMonthName, money, plural } from '../../lib/format'
import { DealsWonChart, RevenueChart } from './Charts'
import { Funnel } from './Funnel'
import { FollowUps, RecentActivity } from './Lists'
import { PipelineBand } from './PipelineBand'

export function DashboardPage() {
  const { data, error, refetch } = useDashboard()
  const forms = useRecordForms()
  if (!data) {
    return (
      <Page title="Dashboard">
        {error ? (
          <LoadError what="the dashboard" onRetry={() => void refetch()} />
        ) : (
          <Loading what="the dashboard" rows={12} />
        )}
      </Page>
    )
  }
  if (!data.has_records) return <Welcome />
  return (
    <Page
      title="Dashboard"
      actions={
        <Button onClick={() => forms.add('deal')}>
          <Plus size={16} strokeWidth={2.4} aria-hidden />
          Add deal
        </Button>
      }
    >
      <Headline data={data} />
      <PipelineBand stages={data.open_stages} />
      <div className="mt-6 grid grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] gap-6">
        <Panel title="Revenue won, last 12 months">
          <RevenueChart months={data.months} />
        </Panel>
        <Panel title="Deals won">
          <DealsWonChart months={data.months} />
        </Panel>
      </div>
      <div className="mt-6">
        <Panel title="Sales funnel">
          <Funnel stages={data.funnel} />
        </Panel>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6">
        <Panel title="Follow-ups">
          <FollowUps entries={data.follow_ups} today={data.today} />
        </Panel>
        <Panel title="Recent activity">
          <RecentActivity entries={data.recent} today={data.today} />
        </Panel>
      </div>
    </Page>
  )
}

function Headline({ data: { headline, months } }: { data: Dashboard }) {
  const lastMonth = longMonthName(months.at(-2)!.month)
  const late = headline.late_count > 0 ? `, ${headline.late_count.toLocaleString('en-US')} late` : ''
  return (
    <dl className="mb-[18px] flex justify-between gap-5">
      <Figure
        label="Open pipeline"
        value={money(headline.open_cents)}
        note={`${plural(headline.open_count, 'open deal')}${late}`}
      />
      <Figure label="Expected revenue" value={money(headline.expected_cents)} note="Value times probability" />
      <Figure
        label="Won this month"
        value={money(headline.won_this_month_cents)}
        note={comparison(headline.won_this_month_cents - headline.won_last_month_cents, lastMonth)}
      />
      <Figure
        label="Deals won this month"
        value={headline.won_this_month_count.toLocaleString('en-US')}
        note={`${headline.won_last_month_count.toLocaleString('en-US')} in ${lastMonth}`}
      />
    </dl>
  )
}

function comparison(difference: number, month: string) {
  if (difference === 0) return `Same as ${month}`
  return `${money(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than ${month}`
}

const Figure = ({ label, value, note }: { label: string; value: string; note: string }) => (
  <div className="flex min-w-0 flex-col-reverse justify-end">
    <dt>
      {label}
      <span className="text-small text-ink-soft block">{note}</span>
    </dt>
    <dd className="num text-figure font-semibold tracking-[-0.05em] break-words">{value}</dd>
  </div>
)

function Welcome() {
  const forms = useRecordForms()
  return (
    <Page title="Dashboard">
      <div className="panel px-5 py-20 text-center">
        <p className="font-serif text-[40px] leading-tight">Every deal, and what to do next.</p>
        <p className="text-ink-soft mx-auto mt-2 mb-6 max-w-md text-balance">
          Your pipeline, revenue and follow-ups will show here. Start with a company you sell to, a person you know
          there, or a deal you're working on.
        </p>
        <div className="flex justify-center gap-3">
          <Button onClick={() => forms.add('deal')}>Add deal</Button>
          <Button look="plain" onClick={() => forms.add('contact')}>
            Add contact
          </Button>
          <Button look="plain" onClick={() => forms.add('organization')}>
            Add organization
          </Button>
        </div>
      </div>
    </Page>
  )
}
