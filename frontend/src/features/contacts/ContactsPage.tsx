import { useList } from '../../api/queries'
import type { Contact } from '../../api/types'
import { TextLink } from '../../components/Button'
import type { Column } from '../../components/DataTable'
import { StatusLabel } from '../../components/Labels'
import { useRecordForms } from '../../components/RecordForms'
import { TableSection } from '../../components/TableSection'
import { STATUSES } from '../../lib/deals'

const columns: Column<Contact>[] = [
  {
    id: 'name',
    label: 'Name',
    width: 16,
    text: (row) => row.name,
    cell: (row) => (
      <TextLink className="font-semibold" to={`/contacts/${row.id}`}>
        {row.name}
      </TextLink>
    ),
  },
  {
    id: 'organization',
    label: 'Organization',
    width: 18,
    text: (row) => row.organization_name ?? '',
    cell: (row) =>
      row.organization_id && <TextLink to={`/organizations/${row.organization_id}`}>{row.organization_name}</TextLink>,
  },
  { id: 'job_title', label: 'Job title', width: 18, text: (row) => row.job_title ?? '' },
  { id: 'email', label: 'Email', width: 23, text: (row) => row.email ?? '' },
  { id: 'phone', label: 'Phone', width: 14, text: (row) => row.phone ?? '' },
  {
    id: 'status',
    label: 'Status',
    width: 11,
    text: (row) => row.status,
    sortBy: (row) => STATUSES.indexOf(row.status),
    cell: (row) => <StatusLabel status={row.status} />,
  },
]

const filter = { column: 'status', label: 'Status', options: STATUSES }

export function ContactsPage() {
  const forms = useRecordForms()
  return (
    <TableSection
      title="Contacts"
      one="contact"
      query={useList('contact')}
      columns={columns}
      firstSort="name"
      filter={filter}
      empty="Contacts are the people you deal with. A new one starts as a lead, and becomes a customer when you win a deal."
      onAdd={() => forms.add('contact')}
      onEdit={(row) => forms.edit('contact', row)}
      onDelete={(row) => forms.remove('contact', row)}
    />
  )
}
