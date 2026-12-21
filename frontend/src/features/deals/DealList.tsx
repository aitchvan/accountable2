import { Plus } from 'lucide-react'
import type { Deal } from '../../api/types'
import { Button, TextLink } from '../../components/Button'
import { LateLabel, StageLabel } from '../../components/Labels'
import { useRecordForms } from '../../components/RecordForms'
import { Panel } from '../../components/RecordPage'
import { STAGES } from '../../lib/deals'
import { formatDate, money } from '../../lib/format'

type DealListProps = { deals: Deal[]; start: Partial<Deal>; empty: string }

/** The deals of an organization or contact, in pipeline order, with a button to add another. */
export function DealList({ deals, start, empty }: DealListProps) {
  const forms = useRecordForms()
  const sorted = deals.toSorted((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage))
  return (
    <Panel
      title="Deals"
      action={
        <Button look="plain" className="py-1.5" onClick={() => forms.add('deal', start)}>
          <Plus size={15} aria-hidden />
          Add deal
        </Button>
      }
    >
      {sorted.length === 0 && <p className="text-ink-soft">{empty}</p>}
      <ul className="grid gap-3.5">
        {sorted.map((deal) => (
          <li key={deal.id} className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <TextLink to={`/deals/${deal.id}`} className="font-semibold break-words">
                {deal.name}
              </TextLink>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="num">{money(deal.value_cents)}</span>
                {deal.close_date && <span className="num text-small text-ink-soft">{formatDate(deal.close_date)}</span>}
              </p>
            </div>
            <div className="flex flex-none flex-wrap justify-end gap-1.5">
              <LateLabel deal={deal} />
              <StageLabel stage={deal.stage} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
