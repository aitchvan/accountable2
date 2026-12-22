import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeApi, renderApp } from '../../test/app'
import { SearchBox } from './SearchBox'
import type { SearchResults } from './types'

const found: SearchResults = {
  organizations: { total: 1, items: [{ id: 4, name: 'Halden Freight' }] },
  contacts: { total: 2, items: [{ id: 9, name: 'Ana Halden', organization_name: 'Halden Freight' }] },
  deals: { total: 26, items: [{ id: 12, name: 'Halden depot upgrade', organization_name: null }] },
}
const none: SearchResults = {
  organizations: { total: 0, items: [] },
  contacts: { total: 0, items: [] },
  deals: { total: 0, items: [] },
}

const box = () => screen.getByRole('searchbox', { name: 'Search' })

it('shows nothing and asks the server nothing while the box is empty (F1)', async () => {
  const api = fakeApi({})
  const { user } = renderApp(<SearchBox />)
  await user.click(box())
  expect(screen.queryByRole('region', { name: 'Search results' })).not.toBeInTheDocument()
  expect(api.calls).toHaveLength(0)
})

it('groups the results, each with its count, and links each one to its record (F2)', async () => {
  fakeApi({ 'GET /search?q=halden': found })
  const { user } = renderApp(<SearchBox />)
  await user.type(box(), 'halden')
  const panel = await screen.findByRole('region', { name: 'Search results' })
  await within(panel).findByRole('heading', { name: 'Organizations (1)' })
  expect(within(panel).getByRole('heading', { name: 'Contacts (2)' })).toBeInTheDocument()
  expect(within(panel).getByRole('heading', { name: 'Deals (26)' })).toBeInTheDocument()
  expect(within(panel).getByRole('link', { name: 'Halden Freight' })).toHaveAttribute('href', '/organizations/4')
  expect(within(panel).getByRole('link', { name: /Ana Halden/ })).toHaveAttribute('href', '/contacts/9')
  expect(within(panel).getByRole('link', { name: /Halden depot upgrade/ })).toHaveAttribute('href', '/deals/12')
})

it('names the organization of a contact or deal, and says when only some are shown', async () => {
  fakeApi({ 'GET /search?q=halden': found })
  const { user } = renderApp(<SearchBox />)
  await user.type(box(), 'halden')
  const panel = await screen.findByRole('region', { name: 'Search results' })
  expect(await within(panel).findByRole('link', { name: /Ana Halden/ })).toHaveTextContent('Halden Freight')
  expect(within(panel).getByText('Showing 1 of 26')).toBeInTheDocument()
})

it('says so when nothing matches, and the button clears the search (F4)', async () => {
  fakeApi({ 'GET /search?q=zzz': none })
  const { user } = renderApp(<SearchBox />)
  await user.type(box(), 'zzz')
  expect(await screen.findByText('No matches for “zzz”. Try part of the name.')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(box()).toHaveValue('')
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Search results' })).not.toBeInTheDocument())
})

it('clears the search when a result is chosen', async () => {
  fakeApi({ 'GET /search?q=halden': found })
  const { user } = renderApp(<SearchBox />)
  await user.type(box(), 'halden')
  await user.click(await screen.findByRole('link', { name: 'Halden Freight' }))
  expect(box()).toHaveValue('')
})

it('says when the search could not be run', async () => {
  fakeApi({ 'GET /search?q=oops': () => ({ status: 503, body: { message: 'Try later' } }) })
  const { user } = renderApp(<SearchBox />)
  await user.type(box(), 'oops')
  expect(await screen.findByText(/Couldn't search right now/)).toBeInTheDocument()
})

it('clears with Escape, and leaves the box on a second Escape', async () => {
  fakeApi({ 'GET /search?q=halden': found })
  const { user } = renderApp(<SearchBox />)
  await user.type(box(), 'halden')
  await user.keyboard('{Escape}')
  expect(box()).toHaveValue('')
  await user.keyboard('{Escape}')
  expect(box()).not.toHaveFocus()
})
