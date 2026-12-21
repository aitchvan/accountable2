import { useList } from '../../api/queries'
import type { Organization } from '../../api/types'
import { TextLink } from '../../components/Button'
import type { Column } from '../../components/DataTable'
import { useRecordForms } from '../../components/RecordForms'
import { TableSection } from '../../components/TableSection'
import { money } from '../../lib/format'
import { Website } from './Website'

const columns: Column<Organization>[] = [
  {
    id: 'name',
    label: 'Name',
    width: 24,
    text: (row) => row.name,
    cell: (row) => (
      <TextLink className="font-semibold" to={`/organizations/${row.id}`}>
        {row.name}
      </TextLink>
    ),
  },
  { id: 'industry', label: 'Industry', width: 17, text: (row) => row.industry ?? '' },
  {
    id: 'website',
    label: 'Website',
    width: 26,
    text: (row) => row.website ?? '',
    cell: (row) => <Website address={row.website} />,
  },
  {
    id: 'contacts',
    label: 'Contacts',
    width: 10,
    figure: true,
    text: (row) => String(row.contact_count),
    sortBy: (row) => row.contact_count,
  },
  {
    id: 'open_deals',
    label: 'Open deals',
    width: 11,
    figure: true,
    text: (row) => String(row.open_deal_count),
    sortBy: (row) => row.open_deal_count,
  },
  {
    id: 'open_value',
    label: 'Open value',
    width: 12,
    figure: true,
    text: (row) => money(row.open_value_cents),
    sortBy: (row) => row.open_value_cents,
  },
]

export function OrganizationsPage() {
  const forms = useRecordForms()
  return (
    <TableSection
      title="Organizations"
      one="organization"
      query={useList('organization')}
      columns={columns}
      firstSort="name"
      empty="Organizations are the companies you do business with. Add one, then link its contacts and deals."
      onAdd={() => forms.add('organization')}
      onEdit={(row) => forms.edit('organization', row)}
      onDelete={(row) => forms.remove('organization', row)}
    />
  )
}
