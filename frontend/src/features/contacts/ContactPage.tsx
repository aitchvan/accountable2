import { TextLink } from '../../components/Button'
import { StatusLabel } from '../../components/Labels'
import { Detail, Details, Panel, RecordPage } from '../../components/RecordPage'
import { Timeline } from '../activities/Timeline'
import { DealList } from '../deals/DealList'

export const ContactPage = () => (
  <RecordPage
    kind="contact"
    label={(contact) => <StatusLabel status={contact.status} />}
    details={(contact) => (
      <>
        <Panel title="Details">
          <Details>
            <Detail label="Organization">
              {contact.organization_id && (
                <TextLink to={`/organizations/${contact.organization_id}`}>{contact.organization_name}</TextLink>
              )}
            </Detail>
            <Detail label="Job title">{contact.job_title}</Detail>
            <Detail label="Email">
              {contact.email && (
                <a
                  href={`mailto:${encodeURIComponent(contact.email).replace('%40', '@')}`}
                  className="text-info-dark hover:underline"
                >
                  {contact.email}
                </a>
              )}
            </Detail>
            <Detail label="Phone">{contact.phone}</Detail>
          </Details>
        </Panel>
        <DealList
          deals={contact.deals}
          start={{ contact_id: contact.id, organization_id: contact.organization_id }}
          empty="No deals with this contact yet."
        />
      </>
    )}
  >
    {(contact) => <Timeline kind="contact" id={contact.id} />}
  </RecordPage>
)
