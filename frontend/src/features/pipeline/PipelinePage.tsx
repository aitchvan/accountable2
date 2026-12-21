import { Plus } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useList, useMoveDeal, usePendingMoves } from '../../api/queries'
import type { Stage } from '../../api/types'
import { Button } from '../../components/Button'
import { Page } from '../../components/Frame'
import { sayError } from '../../components/Messages'
import { useRecordForms } from '../../components/RecordForms'
import { Empty, LoadError, Loading } from '../../components/States'
import { applyMove, toColumns } from '../../lib/board'
import { OPEN_STAGES, totals } from '../../lib/deals'
import { money } from '../../lib/format'
import { Board } from './Board'

export function PipelinePage() {
  const { data, error, refetch } = useList('deal')
  const forms = useRecordForms()
  const pending = usePendingMoves()
  const { mutate } = useMoveDeal((problem) =>
    sayError(`Couldn't move the deal, so it's back where it was. ${problem.message}`),
  )
  const columns = useMemo(
    () => data && toColumns(pending.reduce((deals, move) => applyMove(deals, move), data)),
    [data, pending],
  )

  const addTo = useCallback((stage: Stage) => forms.add('deal', { stage }), [forms])
  const add = (
    <Button onClick={() => forms.add('deal')}>
      <Plus size={16} strokeWidth={2.4} aria-hidden />
      Add deal
    </Button>
  )
  if (!data || !columns) {
    return (
      <Page title="Pipeline">
        {error ? (
          <LoadError what="the pipeline" onRetry={() => void refetch()} />
        ) : (
          <Loading what="the pipeline" rows={10} />
        )}
      </Page>
    )
  }
  if (data.length === 0) {
    return (
      <Page title="Pipeline">
        <Empty title="No deals in the pipeline yet" action={add}>
          Each deal shows here as a card, in a column for its stage. Drag a card to move the deal along.
        </Empty>
      </Page>
    )
  }
  const open = totals(OPEN_STAGES.flatMap((stage) => columns[stage]))
  return (
    <Page
      fill
      title="Pipeline"
      actions={
        <>
          <dl className="mr-4 flex gap-7">
            <Total label="Open pipeline" cents={open.value} />
            <Total label="Expected revenue" cents={open.expected} />
          </dl>
          {add}
        </>
      }
    >
      <Board columns={columns} onMove={mutate} onAdd={addTo} />
    </Page>
  )
}

const Total = ({ label, cents }: { label: string; cents: number }) => (
  <div>
    <dt className="text-small text-ink-soft">{label}</dt>
    <dd className="num text-[20px] leading-[1.2] font-bold">{money(cents)}</dd>
  </div>
)
