import { screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { contact, fakeApi, organization, renderApp } from '../../test/app'
import { OrganizationForm } from '../organizations/OrganizationForm'
import { ContactForm } from './ContactForm'

it('refuses a bad email', async () => {
  const api = fakeApi({ 'GET /organizations': [] })
  const { user } = renderApp(<ContactForm onClose={vi.fn()} />)
  await user.type(screen.getByLabelText('Name'), 'Ana')
  await user.type(screen.getByLabelText('Email'), 'ana@nowhere')
  await user.click(screen.getByRole('button', { name: 'Add contact' }))
  expect(await screen.findByText(/^Enter an email address/)).toBeVisible()
  expect(api.sent('POST')).toHaveLength(0)
})

it('starts as a lead at the organization it was given', async () => {
  const api = fakeApi({ 'GET /organizations': [organization({ id: 7 })], 'POST /contacts': {} })
  const { user } = renderApp(<ContactForm start={{ organization_id: 7 }} onClose={vi.fn()} />)
  expect(await screen.findByText('Halden Freight')).toBeVisible()
  await user.type(screen.getByLabelText('Name'), 'Ana')
  await user.click(screen.getByRole('button', { name: 'Add contact' }))
  await waitFor(() => expect(api.sent('POST')).toHaveLength(1))
  expect(api.sent('POST')[0]!.body).toEqual({
    name: 'Ana',
    email: null,
    phone: null,
    job_title: null,
    status: 'Lead',
    organization_id: 7,
  })
})

it('clears a field that is emptied', async () => {
  const api = fakeApi({ 'GET /organizations': [], 'PATCH /contacts/8': {} })
  const { user } = renderApp(<ContactForm contact={contact({ id: 8, phone: '555' })} onClose={vi.fn()} />)
  await user.clear(screen.getByLabelText('Phone'))
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(api.sent('PATCH')[0]?.body.phone).toBeNull())
})

it('refuses an unsafe website', async () => {
  const api = fakeApi({})
  const { user } = renderApp(<OrganizationForm onClose={vi.fn()} />)
  await user.type(screen.getByLabelText('Name'), 'Halden')
  await user.type(screen.getByLabelText('Website'), 'javascript:alert(1)')
  await user.click(screen.getByRole('button', { name: 'Add organization' }))
  expect(await screen.findByText(/^Enter a web address/)).toBeVisible()
  expect(api.sent('POST')).toHaveLength(0)
})
