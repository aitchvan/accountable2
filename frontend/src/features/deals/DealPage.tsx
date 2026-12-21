import { useSaveRecord } from '../../api/queries'
import type { Deal, Stage } from '../../api/types'
import { TextLink } from '../../components/Button'
import { Field } from '../../components/Field'
import { LateLabel, StageLabel } from '../../components/Labels'
import { say, sayError } from '../../components/Messages'
import { Detail, Details, Panel, RecordPage } from '../../components/RecordPage'
import { Select } from '../../components/Select'
import { STAGES, isClosed } from '../../lib/deals'
import { formatDate, money } from '../../lib/format'
import { Timeline } from '../activities/Timeline'

export const DealPage = () => (
  <RecordPage
    kind="deal"
    label={(deal) => (
      <>
        <StageLabel stage={deal.stage} />
        <LateLabel deal={deal} />
      </>
    )}
    details={(deal) => (
      <Panel title="Details">
        <StagePicker deal={deal} />
        <Details>
          <Detail label="Value">
            <span className="num text-title font-semibold tracking-[-0.05em]">{money(deal.value_cents)}</span>
          </Detail>
          <Detail label="Probability">
            <span className="num">{deal.probability}%</span>
          </Detail>
          <Detail label="Expected revenue">
            <span className="num">{money(deal.expected_cents)}</span>
          </Detail>
          <Detail label={isClosed(deal.stage) ? 'Close date' : 'Expected close date'}>
            {deal.close_date && <span className="num">{formatDate(deal.close_date)}</span>}
          </Detail>
          <Detail label="Organization">
            {deal.organization_id && (
              <TextLink to={`/organizations/${deal.organization_id}`}>{deal.organization_name}</TextLink>
            )}
          </Detail>
          <Detail label="Main contact">
            {deal.contact_id && <TextLink to={`/contacts/${deal.contact_id}`}>{deal.contact_name}</TextLink>}
          </Detail>
        </Details>
      </Panel>
    )}
  >
    {(deal) => <Timeline kind="deal" id={deal.id} />}
  </RecordPage>
)

/** Changes the stage straight away. The backend brings its probability, close date and timeline entry. */
function StagePicker({ deal }: { deal: Deal }) {
  const save = useSaveRecord('deal')
  const change = (stage: Stage) =>
    // The message still shows if the user has gone to another screen by then.
    save.mutateAsync({ id: deal.id, values: { stage } }).then(
      () => say(`Moved to ${stage}`),
      (error: Error) => sayError(`Couldn't change the stage. ${error.message}`),
    )
  return (
    <div className="mb-4">
      <Field label="Stage">
        {(control) => (
          <Select {...control} value={deal.stage} options={STAGES} onChange={change} disabled={save.isPending} />
        )}
      </Field>
    </div>
  )
}
