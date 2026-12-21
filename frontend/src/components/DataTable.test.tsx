import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ContactsPage } from '../features/contacts/ContactsPage'
import { DealsPage } from '../features/deals/DealsPage'
import { contact, deal, fakeApi, renderApp } from '../test/app'

const names = () => screen.getAllByRole('rowheader').map((cell) => cell.textContent)
const heading = (name: string) => screen.getByRole('columnheader', { name })

const DEALS = [
  deal({
    name: 'alpha',
    stage: 'Won',
    value_cents: 900_00,
    probability: 100,
    close_date: '2026-03-02',
    organization_name: 'Corbel Health',
    organization_id: 1,
  }),
  deal({
    name: 'Bravo',
    stage: 'New',
    value_cents: 1_000_00,
    close_date: null,
    contact_name: 'Tomas Wren',
    contact_id: 2,
  }),
  deal({
    name: 'charlie',
    stage: 'Proposal',
    value_cents: 50,
    probability: 50,
    close_date: '2026-01-05',
    is_late: true,
    days_late: 12,
  }),
]
const CONTACTS = [
  contact({ name: 'Ana', status: 'Customer', email: 'ana@example.com' }),
  contact({ name: 'Ben', status: 'Lead', job_title: 'Analyst' }),
  contact({ name: 'Cleo', status: 'Qualified' }),
  contact({ name: 'Dan', status: 'Lead' }),
]

async function openDeals(address = '/deals') {
  fakeApi({ 'GET /deals': DEALS })
  const app = renderApp(<DealsPage />, address)
  await screen.findByRole('table')
  return app
}

async function openContacts(address = '/contacts') {
  fakeApi({ 'GET /contacts': CONTACTS })
  const app = renderApp(<ContactsPage />, address)
  await screen.findByRole('table')
  return app
}

it.each([
  ['ALPHA', ['alpha']],
  ['corbel', ['alpha']],
  ['wren', ['Bravo']],
  ['prop', ['charlie']],
  ['$1,000', ['Bravo']],
  ['50%', ['charlie']],
  ['2 mar', ['alpha']],
  ['late 12', ['charlie']],
  ['  bravo ', ['Bravo']],
])('searches every column, ignoring case: %s', async (search, expected) => {
  const { user } = await openDeals()
  await user.type(screen.getByRole('searchbox'), search)
  await waitFor(() => expect(names()).toEqual(expected))
})

it('starts by close date with blanks last, and keeps them last both ways', async () => {
  const { user } = await openDeals()
  expect(names()).toEqual(['charlie', 'alpha', 'Bravo'])
  expect(heading('Close date')).toHaveAttribute('aria-sort', 'ascending')
  await user.click(within(heading('Close date')).getByRole('button'))
  expect(names()).toEqual(['alpha', 'charlie', 'Bravo'])
  expect(heading('Close date')).toHaveAttribute('aria-sort', 'descending')
})

it.each([
  ['Name', ['alpha', 'Bravo', 'charlie']],
  ['Stage', ['Bravo', 'charlie', 'alpha']],
  ['Value', ['charlie', 'alpha', 'Bravo']],
])('sorts by %s, ascending and then descending', async (column, expected) => {
  const { user } = await openDeals()
  await user.click(within(heading(column)).getByRole('button'))
  expect(names()).toEqual(expected)
  await user.click(within(heading(column)).getByRole('button'))
  expect(names()).toEqual(expected.toReversed())
})

it('sorts statuses from lead to customer', async () => {
  const { user } = await openContacts()
  await user.click(within(heading('Status')).getByRole('button'))
  expect(names()).toEqual(['Ben', 'Dan', 'Cleo', 'Ana'])
})

it('filters by status with counts, together with search and sort', async () => {
  const { user } = await openContacts()
  expect(screen.getByRole('button', { name: 'All 4' })).toHaveAttribute('aria-pressed', 'true')
  await user.click(screen.getByRole('button', { name: 'Lead 2' }))
  expect(names()).toEqual(['Ben', 'Dan'])
  await user.click(within(heading('Name')).getByRole('button'))
  expect(names()).toEqual(['Dan', 'Ben'])
  await user.type(screen.getByRole('searchbox'), 'an')
  // "an" is in Ana, Dan and Ben's job title.
  expect(await screen.findByRole('button', { name: 'All 3' })).toBeVisible()
  expect(names()).toEqual(['Dan', 'Ben'])
  expect(screen.getByText('2 of 4 contacts')).toBeVisible()
  await waitFor(() =>
    expect(screen.getByTestId('address')).toHaveTextContent('/contacts?status=Lead&sort=name&order=desc&search=an'),
  )
})

it('opens with the search, sort and filter in the address', async () => {
  await openContacts('/contacts?search=n&status=Lead&sort=name&order=desc')
  expect(screen.getByRole('searchbox')).toHaveValue('n')
  expect(names()).toEqual(['Dan', 'Ben'])
})

it('ignores a sort or filter that means nothing', async () => {
  await openContacts('/contacts?status=Friend&sort=shoe')
  expect(names()).toHaveLength(4)
})

it('offers to clear a search with no matches', async () => {
  fakeApi({ 'GET /contacts': CONTACTS })
  const { user } = renderApp(<ContactsPage />, '/contacts?status=Customer&search=zzz')
  expect(await screen.findByText('No contacts match')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Clear search and filter' }))
  expect(names()).toHaveLength(4)
  expect(screen.getByRole('searchbox')).toHaveValue('')
  expect(screen.getByTestId('address')).toHaveTextContent(/^\/contacts$/)
})
