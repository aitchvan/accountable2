import { Plus } from 'lucide-react'
import type { OrganizationDetail } from '../../api/types'
import { Button, TextLink } from '../../components/Button'
import { StatusLabel } from '../../components/Labels'
import { useRecordForms } from '../../components/RecordForms'
import { Detail, Details, Panel, RecordPage } from '../../components/RecordPage'
import { money } from '../../lib/format'
import { DealList } from '../deals/DealList'
import { Website } from './Website'

export const OrganizationPage = () => (
  <RecordPage
    kind="organization"
    details={(organization) => (
      <Panel title="Details">
        <Details>
          <Detail label="Industry">{organization.industry}</Detail>
          <Detail label="Website">{organization.website && <Website address={organization.website} />}</Detail>
          <Detail label="Open pipeline">
            <span className="num">{money(organization.open_value_cents)}</span>
          </Detail>
          <Detail label="Notes">{organization.notes}</Detail>
        </Details>
      </Panel>
    )}
  >
    {(organization) => (
      <>
        <Contacts organization={organization} />
        <DealList
          deals={organization.deals}
          start={{ organization_id: organization.id }}
          empty="No deals with this organization yet."
        />
      </>
    )}
  </RecordPage>
)

function Contacts({ organization }: { organization: OrganizationDetail }) {
  const forms = useRecordForms()
  return (
    <Panel
      title="Contacts"
      action={
        <Button
          look="plain"
          className="py-1.5"
          onClick={() => forms.add('contact', { organization_id: organization.id })}
        >
          <Plus size={15} aria-hidden />
          Add contact
        </Button>
      }
    >
      {organization.contacts.length === 0 && <p className="text-ink-soft">No contacts at this organization yet.</p>}
      <ul className="grid gap-3.5">
        {organization.contacts.map((contact) => (
          <li key={contact.id} className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <TextLink to={`/contacts/${contact.id}`} className="font-semibold break-words">
                {contact.name}
              </TextLink>
              <p className="text-ink-soft break-words">{contact.job_title}</p>
            </div>
            <StatusLabel status={contact.status} />
          </li>
        ))}
      </ul>
    </Panel>
  )
}
