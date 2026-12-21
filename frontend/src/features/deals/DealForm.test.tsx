import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { Deal } from '../../api/types'
import { todayDate } from '../../lib/format'
import { contact, deal, fakeApi, organization, renderApp } from '../../test/app'
import { DealForm } from './DealForm'

const HALDEN = organization({ id: 1 })
const CORBEL = organization({ id: 2, name: 'Corbel Health' })
const PRIYA = contact({ id: 3, organization_id: 2, organization_name: 'Corbel Health' })

function open(props: { deal?: Deal; start?: Partial<Deal> } = {}, save: unknown = {}) {
  const api = fakeApi({
    'GET /organizations': [HALDEN, CORBEL],
    'GET /contacts': [contact({ id: 4, name: 'Ana Lee' }), PRIYA],
    'POST /deals': save,
    [`PATCH /deals/${props.deal?.id}`]: save,
  })
  const onClose = vi.fn()
  return { api, onClose, ...renderApp(<DealForm {...props} onClose={onClose} />) }
}

const field = (label: string | RegExp) => screen.getByLabelText(label)

async function chooseStage(user: UserEvent, stage: string) {
  await user.click(field('Stage'))
  await user.click(await screen.findByRole('option', { name: stage }))
}

async function choose(user: UserEvent, label: string, name: string) {
  await user.click(field(label))
  await user.click(await screen.findByRole('option', { name: new RegExp(name) }))
}

it('needs a name, and sends nothing without one', async () => {
  const { api, user } = open()
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByText('Enter a name.')).toBeVisible()
  expect(field('Name')).toHaveAttribute('aria-invalid', 'true')
  expect(field('Name')).toHaveAccessibleDescription('Enter a name.')
  expect(api.sent('POST')).toHaveLength(0)
})

it('checks the value, probability and date', async () => {
  const { user } = open()
  await user.type(field('Name'), 'Deal')
  await user.type(field(/^Value/), '-5')
  await user.clear(field(/^Probability/))
  await user.type(field(/^Probability/), '120')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByText('Enter a value of $0 or more.')).toBeVisible()
  expect(screen.getByText('Enter a whole number from 0 to 100.')).toBeVisible()
})

it('needs a closed deal to have a date that is not in the future', async () => {
  const { user } = open()
  await user.type(field('Name'), 'Deal')
  await chooseStage(user, 'Won')
  fireEvent.change(field(/^Close date/), { target: { value: '2999-01-01' } })
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByText("A closed deal's date can't be in the future.")).toBeVisible()
  fireEvent.change(field(/^Close date/), { target: { value: '' } })
  expect(await screen.findByText('A closed deal needs a close date.')).toBeVisible()
})

it('sends what was typed', async () => {
  const { api, user, onClose } = open()
  await user.type(field('Name'), '  Ward scheduling ')
  await user.type(field(/^Value/), '$12,500.50')
  await choose(user, 'Organization', 'Halden Freight')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(api.sent('POST')[0]!.body).toEqual({
    name: 'Ward scheduling',
    organization_id: 1,
    contact_id: null,
    stage: 'New',
    value_cents: 1_250_050,
    probability: 10,
    close_date: null,
  })
  expect(screen.getByText('Deal added')).toBeVisible()
})

it('fills in the usual probability when the stage changes, and lets it be changed', async () => {
  const { user } = open({ deal: deal({ stage: 'New', probability: 42, close_date: '2027-03-01' }) })
  expect(field(/^Probability/)).toHaveValue('42')
  await chooseStage(user, 'Proposal')
  expect(field(/^Probability/)).toHaveValue('50')
  expect(field(/close date$/)).toHaveValue('2027-03-01')
  await user.clear(field(/^Probability/))
  await user.type(field(/^Probability/), '60')
  expect(field(/^Probability/)).toHaveValue('60')
  // Back to where it started, so nothing about the deal has changed.
  await chooseStage(user, 'New')
  expect(field(/^Probability/)).toHaveValue('42')
})

it('dates a closing deal today, fixes its probability, and undoes both', async () => {
  const { user } = open({ deal: deal({ stage: 'Negotiation', probability: 80, close_date: '2027-03-01' }) })
  await chooseStage(user, 'Won')
  expect(field('Close date')).toHaveValue(todayDate())
  expect(field(/^Probability/)).toHaveValue('100')
  expect(field(/^Probability/)).toHaveAttribute('readonly')
  await chooseStage(user, 'Lost')
  expect(field(/^Probability/)).toHaveValue('0')
  await chooseStage(user, 'Proposal')
  expect(field('Expected close date')).toHaveValue('2027-03-01')
  await chooseStage(user, 'Negotiation')
  expect(field(/^Probability/)).toHaveValue('80')
})

it('keeps the close date when a deal is reopened', async () => {
  const { user } = open({ deal: deal({ stage: 'Won', probability: 100, close_date: '2026-05-01' }) })
  await chooseStage(user, 'Negotiation')
  expect(field('Expected close date')).toHaveValue('2026-05-01')
  expect(field(/^Probability/)).toHaveValue('75')
})

it('keeps a date typed while reopening when the stage changes again', async () => {
  const { user } = open({ deal: deal({ stage: 'Won', probability: 100, close_date: '2026-05-01' }) })
  await chooseStage(user, 'New')
  fireEvent.change(field('Expected close date'), { target: { value: '2999-03-01' } })
  await chooseStage(user, 'Proposal')
  expect(field('Expected close date')).toHaveValue('2999-03-01')
})

it('keeps a past date typed before the deal is won', async () => {
  const { api, user, onClose } = open()
  await user.type(field('Name'), 'Past win')
  fireEvent.change(field('Expected close date'), { target: { value: '2020-11-05' } })
  await chooseStage(user, 'Won')
  expect(field('Close date')).toHaveValue('2020-11-05')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(api.sent('POST')[0]!.body).toMatchObject({ stage: 'Won', close_date: '2020-11-05' })
})

it('swaps a typed future or blank date for today on closing, and brings it back on reopening', async () => {
  const { user } = open({ deal: deal({ stage: 'New', close_date: '2026-05-01' }) })
  for (const typed of ['2999-03-01', '']) {
    fireEvent.change(field('Expected close date'), { target: { value: typed } })
    await chooseStage(user, 'Won')
    expect(field('Close date')).toHaveValue(todayDate())
    await chooseStage(user, 'Proposal')
    expect(field('Expected close date')).toHaveValue(typed)
  }
})

it('starts at the stage it was given', () => {
  open({ start: { stage: 'Qualified' } })
  expect(field('Stage')).toHaveTextContent('Qualified')
  expect(field(/^Probability/)).toHaveValue('25')
})

it("fills in the contact's organization only when there is none", async () => {
  const { user } = open()
  await choose(user, 'Main contact', 'Priya')
  expect(field('Organization')).toHaveTextContent('Corbel Health')
  await choose(user, 'Organization', 'Halden Freight')
  await choose(user, 'Main contact', 'No main contact')
  await choose(user, 'Main contact', 'Priya')
  expect(field('Organization')).toHaveTextContent('Halden Freight')
})

it('searches the organizations', async () => {
  const { user } = open()
  await user.click(field('Organization'))
  await user.type(await screen.findByPlaceholderText('Search organizations'), 'corb')
  expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Corbel Health'])
  await user.keyboard('{Enter}')
  expect(field('Organization')).toHaveTextContent('Corbel Health')
})

it("shows the server's messages beside their fields and keeps what was typed", async () => {
  const refuse = () => ({ status: 422, body: { message: 'x', errors: { close_date: 'Not that day.' } } })
  const { user, onClose } = open({}, refuse)
  await user.type(field('Name'), 'Deal')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByText('Not that day.')).toBeVisible()
  expect(field(/close date$/)).toHaveAccessibleDescription('Not that day.')
  expect(field('Name')).toHaveValue('Deal')
  expect(onClose).not.toHaveBeenCalled()
})

it('says so when saving fails, and can try again', async () => {
  let working = false
  const { user, onClose } = open({}, () => (working ? { status: 201, body: {} } : { status: 500 }))
  await user.type(field('Name'), 'Deal')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    "Couldn't save the deal. Check that Accountable is still running, then try again.",
  )
  expect(field('Name')).toHaveValue('Deal')
  working = true
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
})

it('asks before closing with unsaved changes', async () => {
  const { user, onClose } = open()
  await user.type(field('Name'), 'Deal')
  await user.keyboard('{Escape}')
  const question = await screen.findByRole('alertdialog', { name: 'Discard your changes?' })
  await user.click(within(question).getByRole('button', { name: 'Keep editing' }))
  expect(field('Name')).toHaveValue('Deal')
  expect(onClose).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  await user.click(await screen.findByRole('button', { name: 'Discard' }))
  expect(onClose).toHaveBeenCalled()
})

it('closes straight away when nothing has changed', async () => {
  const { user, onClose } = open()
  await user.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalled()
})
