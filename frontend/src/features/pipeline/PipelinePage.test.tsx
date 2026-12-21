import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { Deal, Stage } from '../../api/types'
import { applyMove } from '../../lib/board'
import { todayDate } from '../../lib/format'
import { deal, fakeApi, renderApp } from '../../test/app'
import { PipelinePage } from './PipelinePage'

const DEALS = [
  deal({ id: 1, name: 'Alpha', stage: 'New', position: 0, value_cents: 10_000_00, probability: 10 }),
  deal({ id: 2, name: 'Bravo', stage: 'New', position: 1, value_cents: 20_000_00, probability: 10 }),
  deal({ id: 3, name: 'Charlie', stage: 'Qualified', position: 0, value_cents: 5_000_00, probability: 40 }),
]

/** A backend that keeps the board, answers when told to, and can refuse. */
function open() {
  let saved: Deal[] = DEALS
  const waiting: ((ok: boolean) => void)[] = []
  const move = (id: number) => (body: { stage: Stage; before_id: number | null }) =>
    new Promise((resolve) =>
      waiting.push((ok) => {
        if (ok) saved = applyMove(saved, { id, ...body })
        resolve(ok ? { body: saved.find((each) => each.id === id) } : { status: 500 })
      }),
    )
  const api = fakeApi({
    'GET /deals': () => ({ body: saved }),
    ...Object.fromEntries(DEALS.map(({ id }) => [`POST /deals/${id}/move`, move(id)])),
  })
  return { api, waiting, ...renderApp(<PipelinePage />) }
}

const column = (stage: Stage) => screen.getByRole('region', { name: stage })
const cards = (stage: Stage) =>
  within(column(stage))
    .queryAllByRole('link')
    .map((link) => link.textContent)
const grip = (name: string) => screen.getByRole('button', { name: `Move ${name}` })
const boardTotals = () => screen.getAllByRole('definition').map((each) => each.textContent)

type User = ReturnType<typeof open>['user']
async function carry(user: User, name: string, keys: string) {
  grip(name).focus()
  await user.keyboard(`[Space]${keys}[Space]`)
}

it('shows totals for open deals and for each column', async () => {
  open()
  await screen.findByText('Alpha')
  expect(boardTotals()).toEqual(['$35,000', '$5,000'])
  expect(column('New')).toHaveTextContent('$30,0002 deals$3,000 expected')
  expect(column('Won')).toHaveTextContent('$00 deals$0 expected')
})

it('moves the card and changes the figures before the move is saved', async () => {
  const { api, user, waiting } = open()
  await screen.findByText('Alpha')
  await carry(user, 'Bravo', '{ArrowRight}')
  expect(cards('New')).toEqual(['Alpha'])
  expect(cards('Qualified')).toEqual(['Charlie', 'Bravo'])
  expect(boardTotals()).toEqual(['$35,000', '$8,000'])
  expect(column('Qualified')).toHaveTextContent('$25,0002 deals$7,000 expected')
  expect(api.sent('POST')[0]).toMatchObject({ path: '/deals/2/move', body: { stage: 'Qualified', before_id: null } })
  waiting[0]!(true)
  await waitFor(() => expect(api.sent('GET')).toHaveLength(2))
  expect(cards('Qualified')).toEqual(['Charlie', 'Bravo'])
})

it('puts the card and figures back when saving fails, and says why', async () => {
  const { user, waiting } = open()
  await screen.findByText('Alpha')
  await carry(user, 'Alpha', '{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
  expect(cards('Won')).toEqual(['Alpha'])
  expect(boardTotals()).toEqual(['$25,000', '$4,000'])
  await waitFor(() => expect(waiting).toHaveLength(1))
  waiting[0]!(false)
  expect(await screen.findByText(/^Couldn't move the deal, so it's back where it was/)).toBeVisible()
  await waitFor(() => expect(cards('New')).toEqual(['Alpha', 'Bravo']))
  expect(boardTotals()).toEqual(['$35,000', '$5,000'])
})

it('sends quick moves one at a time, in order', async () => {
  const { api, user, waiting } = open()
  await screen.findByText('Alpha')
  await carry(user, 'Alpha', '{ArrowRight}')
  await carry(user, 'Alpha', '{ArrowRight}')
  await carry(user, 'Bravo', '{ArrowRight}')
  expect(api.sent('POST').map((call) => call.path)).toEqual(['/deals/1/move'])
  // Everything already shows where it was dropped.
  expect([cards('New'), cards('Qualified'), cards('Proposal')]).toEqual([[], ['Bravo', 'Charlie'], ['Alpha']])
  waiting[0]!(true)
  await waitFor(() => expect(waiting).toHaveLength(2))
  expect([cards('Qualified'), cards('Proposal')]).toEqual([['Bravo', 'Charlie'], ['Alpha']])
  // A failure in the middle undoes that move only.
  waiting[1]!(false)
  await waitFor(() => expect(waiting).toHaveLength(3))
  waiting[2]!(true)
  await waitFor(() => expect(api.sent('GET')).toHaveLength(2))
  expect(api.sent('POST').map((call) => call.body.stage)).toEqual(['Qualified', 'Proposal', 'Qualified'])
  expect(cards('Proposal')).toEqual([])
  expect(cards('Qualified').toSorted()).toEqual(['Alpha', 'Bravo', 'Charlie'])
})

it('announces each step, and Escape puts the card back', async () => {
  const { api, user } = open()
  await screen.findByText('Alpha')
  grip('Alpha').focus()
  expect(grip('Alpha')).toHaveAccessibleDescription(/Press Space to pick up/)
  const said = () =>
    screen
      .getAllByRole('status')
      .map((each) => each.textContent)
      .join()
  await user.keyboard('[Space]')
  expect(said()).toContain('Alpha picked up from New, position 1 of 2.')
  await user.keyboard('{ArrowDown}')
  expect(said()).toContain('New, position 2 of 2.')
  await user.keyboard('{ArrowRight}')
  expect(said()).toContain('Qualified, position 2 of 2.')
  await user.keyboard('{ArrowUp}')
  expect(said()).toContain('Qualified, position 1 of 2.')
  await user.keyboard('{Escape}')
  expect(said()).toContain('Move canceled. Alpha is still in New.')
  expect(api.sent('POST')).toHaveLength(0)
})

it('keeps the focus on a card that was dropped, and sends nothing if it did not move', async () => {
  const { api, user } = open()
  await screen.findByText('Alpha')
  await carry(user, 'Alpha', '{ArrowRight}{ArrowLeft}')
  expect(api.sent('POST')).toHaveLength(0)
  await carry(user, 'Alpha', '{ArrowRight}')
  expect(grip('Alpha')).toHaveFocus()
})

it('dates a card that is won today', async () => {
  const { user } = open()
  await screen.findByText('Alpha')
  await carry(user, 'Charlie', '{ArrowRight}{ArrowRight}{ArrowRight}')
  expect(cards('Won')).toEqual(['Charlie'])
  expect(column('Won')).toHaveTextContent(String(Number(todayDate().slice(8))))
  expect(column('Won')).toHaveTextContent('100%')
})
