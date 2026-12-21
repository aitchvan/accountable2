import { useList } from '../../api/queries'
import type { Deal } from '../../api/types'
import { TextLink } from '../../components/Button'
import type { Column } from '../../components/DataTable'
import { LateLabel, StageLabel, lateText } from '../../components/Labels'
import { useRecordForms } from '../../components/RecordForms'
import { TableSection } from '../../components/TableSection'
import { STAGES } from '../../lib/deals'
import { formatDate, money } from '../../lib/format'

const columns: Column<Deal>[] = [
  {
    id: 'name',
    label: 'Name',
    width: 19,
    text: (row) => row.name,
    cell: (row) => (
      <TextLink className="font-semibold" to={`/deals/${row.id}`}>
        {row.name}
      </TextLink>
    ),
  },
  {
    id: 'organization',
    label: 'Organization',
    width: 17,
    text: (row) => row.organization_name ?? '',
    cell: (row) =>
      row.organization_id && <TextLink to={`/organizations/${row.organization_id}`}>{row.organization_name}</TextLink>,
  },
  {
    id: 'contact',
    label: 'Main contact',
    width: 12,
    text: (row) => row.contact_name ?? '',
    cell: (row) => row.contact_id && <TextLink to={`/contacts/${row.contact_id}`}>{row.contact_name}</TextLink>,
  },
  {
    id: 'stage',
    label: 'Stage',
    width: 11,
    text: (row) => row.stage,
    sortBy: (row) => STAGES.indexOf(row.stage),
    cell: (row) => <StageLabel stage={row.stage} />,
  },
  {
    id: 'value',
    label: 'Value',
    width: 11,
    figure: true,
    text: (row) => money(row.value_cents),
    sortBy: (row) => row.value_cents,
  },
  {
    id: 'probability',
    label: 'Probability',
    width: 10,
    figure: true,
    text: (row) => `${row.probability}%`,
    sortBy: (row) => row.probability,
  },
  {
    id: 'close_date',
    label: 'Close date',
    width: 20,
    figure: true,
    sortBy: (row) => row.close_date,
    text: (row) => [lateText(row), row.close_date && formatDate(row.close_date)].filter(Boolean).join(' '),
    cell: (row) => (
      // When there's little room, the label is cut short and never the date.
      <span className="flex items-center justify-end gap-1.5">
        <span className="min-w-0 truncate font-sans tracking-normal">
          <LateLabel deal={row} />
        </span>
        {row.close_date && <span className="flex-none">{formatDate(row.close_date)}</span>}
      </span>
    ),
  },
]

export function DealsPage() {
  const forms = useRecordForms()
  return (
    <TableSection
      title="Deals"
      one="deal"
      query={useList('deal')}
      columns={columns}
      firstSort="close_date"
      empty="Deals are your potential sales. Add one with its value and expected close date, then move it through the pipeline."
      onAdd={() => forms.add('deal')}
      onEdit={(row) => forms.edit('deal', row)}
      onDelete={(row) => forms.remove('deal', row)}
    />
  )
}
