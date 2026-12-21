import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrganizationsPage } from '../features/organizations/OrganizationsPage'
import { fakeApi, organization, renderApp } from '../test/app'
import { describeImpact } from './DeleteDialog'

const none = { contacts: 0, deals: 0, activities: 0, stage_changes: 0 }

describe('what will happen', () => {
  it('for an organization', () => {
    expect(describeImpact('organization', { ...none, contacts: 3, deals: 1 })).toBe(
      "Its 3 contacts and 1 deal will be kept, with no organization. This can't be undone.",
    )
  })
  it('for a contact', () => {
    expect(describeImpact('contact', { ...none, deals: 2, activities: 1 })).toBe(
      "Their 2 deals will be kept, with no main contact. The 1 activity logged on this contact will be deleted too. This can't be undone.",
    )
  })
  it('for a deal', () => {
    expect(describeImpact('deal', { ...none, activities: 4, stage_changes: 2 })).toBe(
      "Its 4 activities and 2 stage changes will be deleted too. This can't be undone.",
    )
  })
  it('for a record with no links', () => {
    expect(describeImpact('deal', none)).toBe("Nothing else will be affected. This can't be undone.")
  })
})

function open(deletion: { status: number }) {
  let rows = [organization({ id: 5 })]
  const api = fakeApi({
    'GET /organizations': () => ({ body: rows }),
    'GET /organizations/5/delete-impact': { ...none, contacts: 2 },
    'DELETE /organizations/5': () => {
      if (deletion.status === 204) rows = []
      return deletion
    },
  })
  return { api, ...renderApp(<OrganizationsPage />) }
}

it('asks first, and does nothing on cancel', async () => {
  const { api, user } = open({ status: 204 })
  await user.click(await screen.findByRole('button', { name: 'Delete Halden Freight' }))
  const dialog = await screen.findByRole('alertdialog', { name: 'Delete Halden Freight?' })
  await waitFor(() => expect(dialog).toHaveTextContent('Its 2 contacts will be kept'))
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(api.sent('DELETE')).toHaveLength(0)
})

it('deletes and says so', async () => {
  const { user } = open({ status: 204 })
  await user.click(await screen.findByRole('button', { name: 'Delete Halden Freight' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled())
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText('Organization deleted')).toBeVisible()
  expect(await screen.findByText('No organizations yet')).toBeVisible()
})

it('says when it could not delete, and keeps the record', async () => {
  const { user } = open({ status: 500 })
  await user.click(await screen.findByRole('button', { name: 'Delete Halden Freight' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled())
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText(/^Couldn't delete Halden Freight/)).toBeVisible()
  expect(screen.getByText('Halden Freight')).toBeInTheDocument()
})
