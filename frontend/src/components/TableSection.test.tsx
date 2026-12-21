import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { DealsPage } from '../features/deals/DealsPage'
import { deal, fakeApi, renderApp } from '../test/app'

it('says that it is loading, then shows the rows', async () => {
  let answer: ((value: { body: unknown }) => void) | undefined
  fakeApi({ 'GET /deals': () => new Promise((resolve) => (answer = resolve)) })
  renderApp(<DealsPage />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading deals')
  await expect.poll(() => answer).toBeDefined()
  answer!({ body: [deal()] })
  expect(await screen.findByRole('link', { name: 'Route planning' })).toBeVisible()
})

it('explains an empty section and opens the form for a first record', async () => {
  fakeApi({ 'GET /deals': [], 'GET /organizations': [], 'GET /contacts': [] })
  const { user } = renderApp(<DealsPage />)
  expect(await screen.findByRole('heading', { name: 'No deals yet' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeVisible()
})

it('shows an error with a retry that works', async () => {
  let working = false
  fakeApi({ 'GET /deals': () => (working ? { body: [deal()] } : { status: 500 }) })
  const { user } = renderApp(<DealsPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load deals")
  working = true
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('link', { name: 'Route planning' })).toBeVisible()
})
