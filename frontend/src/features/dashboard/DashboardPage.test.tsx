import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { ActivityEntry, Dashboard } from '../../api/types'
import { fakeApi, renderApp } from '../../test/app'
import { DashboardPage } from './DashboardPage'

const followUp = (values: Partial<ActivityEntry>): ActivityEntry => ({
  kind: 'activity',
  id: 1,
  type: 'Call',
  description: 'Call back',
  at: '2026-12-01T10:00:00',
  done: false,
  follow_up_date: null,
  days_overdue: 0,
  contact: null,
  deal: { id: 7, name: 'Cold chain' },
  added_by: null,
  changed_by: null,
  ...values,
})

const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  month: `2026-${String(index + 1).padStart(2, '0')}`,
  won_cents: index * 1_000_050,
  won_count: index,
}))

const DATA: Dashboard = {
  today: '2026-12-21',
  has_records: true,
  headline: {
    open_cents: 50_000_00,
    open_count: 3,
    late_count: 1,
    expected_cents: 20_000_50,
    won_this_month_cents: 9_000_00,
    won_this_month_count: 2,
    won_last_month_cents: 4_000_00,
    won_last_month_count: 1,
  },
  months: MONTHS,
  open_stages: (['New', 'Qualified', 'Proposal', 'Negotiation'] as const).map((stage, index) => ({
    stage,
    count: index,
    value_cents: index * 10_000_00,
    expected_cents: index * 1_000_00,
  })),
  funnel: (['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'] as const).map((stage, index) => ({
    stage,
    count: 9 - index,
    value_cents: (9 - index) * 123_456_00,
  })),
  follow_ups: [
    followUp({ id: 1, description: 'Late one', follow_up_date: '2026-12-20', days_overdue: 1 }),
    followUp({ id: 2, description: 'Due one', follow_up_date: '2026-12-21' }),
    followUp({
      id: 3,
      description: null,
      follow_up_date: '2026-12-29',
      deal: null,
      contact: { id: 4, name: 'Priya Nandan' },
    }),
  ],
  recent: [
    {
      kind: 'stage_change',
      id: 9,
      at: '2026-12-21T09:05:00',
      from_stage: 'New',
      to_stage: 'Lost',
      contact: null,
      deal: { id: 7, name: 'Cold chain' },
    },
    followUp({ id: 8, description: 'Sent prices', at: '2026-12-18T09:05:00' }),
  ],
}

function open(changes: Partial<Dashboard> = {}) {
  fakeApi({ 'GET /dashboard': { ...DATA, ...changes } })
  return renderApp(<DashboardPage />)
}

const figures = async (caption: string) => {
  const table = await screen.findByRole('table', { name: caption })
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent))
}

it('shows the headline figures, compared with last month', async () => {
  open()
  const values = (await screen.findAllByRole('definition')).map((each) => each.textContent)
  expect(values).toEqual(['$50,000', '$20,000.50', '$9,000', '2'])
  const labels = screen.getAllByRole('term').map((each) => each.textContent)
  expect(labels).toEqual([
    'Open pipeline3 open deals, 1 late',
    'Expected revenueValue times probability',
    'Won this month$5,000 more than November',
    'Deals won this month1 in November',
  ])
})

it.each([
  [4_000_00, 'Same as November'],
  [1_000_50, '$2,999.50 less than November'],
])('compares %i cents with last month', async (won_this_month_cents, text) => {
  open({ headline: { ...DATA.headline, won_this_month_cents } })
  expect(await screen.findByText(text)).toBeInTheDocument()
})

it('gives each chart as text, with exact figures', async () => {
  open()
  const revenue = await figures('Revenue won by month')
  expect(revenue).toHaveLength(12)
  expect(revenue[0]).toEqual(['January 2026', '$0'])
  expect(revenue[1]).toEqual(['February 2026', '$10,000.50'])
  const won = await figures('Deals won by month')
  expect(won).toHaveLength(12)
  expect(won[11]).toEqual(['December 2026', '11'])
  expect(await figures('Value and number of deals that reached each stage')).toEqual([
    ['New', '$1,111,104', '9'],
    ['Qualified', '$987,648', '8'],
    ['Proposal', '$864,192', '7'],
    ['Negotiation', '$740,736', '6'],
    ['Won', '$617,280', '5'],
  ])
})

it('labels follow-ups as overdue, today or by date, and links each to its record', async () => {
  open()
  const list = await screen.findByRole('list', { name: 'Follow-ups to do' })
  const items = within(list).getAllByRole('listitem')
  expect(items.map((each) => each.textContent)).toEqual([
    'Late oneCold chainOverdue 1 day',
    'Due oneCold chainToday',
    'CallPriya Nandan29 Dec',
  ])
  expect(within(items[0]!).getByRole('link')).toHaveAttribute('href', '/deals/7')
  expect(within(items[2]!).getByRole('link')).toHaveAttribute('href', '/contacts/4')
})

it('lists recent activity and stage changes', async () => {
  open()
  const list = await screen.findByRole('list', { name: 'Latest activity' })
  expect(
    within(list)
      .getAllByRole('listitem')
      .map((each) => each.textContent),
  ).toEqual(['Moved from New to LostCold chainToday, 09:05', 'Sent pricesCold chain18 Dec'])
})

it('links the open pipeline to the board', async () => {
  open()
  const band = await screen.findByRole('region', { name: 'Open pipeline by stage' })
  const links = within(band).getAllByRole('link')
  expect(links[1]).toHaveTextContent('Qualified$10,0001 deal$1,000 expected')
  for (const link of links) expect(link).toHaveAttribute('href', '/pipeline')
})

it('still makes sense with records but nothing to show', async () => {
  open({
    follow_ups: [],
    recent: [],
    months: MONTHS.map((month) => ({ ...month, won_cents: 0, won_count: 0 })),
    funnel: DATA.funnel.map((stage) => ({ ...stage, count: 0, value_cents: 0 })),
  })
  expect(await screen.findByText(/^Nothing to follow up/)).toBeInTheDocument()
  expect(screen.getByText(/^Nothing yet/)).toBeInTheDocument()
})

it('welcomes a new user, with ways to begin', async () => {
  const { user } = open({ has_records: false })
  expect(await screen.findByRole('button', { name: 'Add contact' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Add organization' })).toBeInTheDocument()
  expect(screen.queryByRole('table')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByRole('dialog')).toBeInTheDocument()
})
