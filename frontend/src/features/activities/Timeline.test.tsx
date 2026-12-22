import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { ActivityEntry, StageChangeEntry } from '../../api/types'
import { localDate, momentToInput, todayDate } from '../../lib/format'
import { fakeApi, renderApp } from '../../test/app'
import { Timeline } from './Timeline'

const activity = (values: Partial<ActivityEntry> = {}): ActivityEntry => ({
  kind: 'activity',
  id: 1,
  at: '2026-05-03T09:00:00Z',
  contact: null,
  deal: null,
  type: 'Call',
  description: 'Talked prices',
  follow_up_date: null,
  done: false,
  days_overdue: 0,
  added_by: null,
  changed_by: null,
  ...values,
})
const change: StageChangeEntry = {
  kind: 'stage_change',
  id: 1,
  at: '2026-05-04T09:00:00Z',
  contact: null,
  deal: { id: 7, name: 'Ward scheduling' },
  from_stage: 'Proposal',
  to_stage: 'Negotiation',
}

function open(entries: unknown[], handlers = {}, kind: 'deal' | 'contact' = 'deal') {
  const api = fakeApi({ [`GET /${kind}s/7/timeline`]: entries, ...handlers })
  return { api, ...renderApp(<Timeline kind={kind} id={7} />) }
}
afterEach(() => void vi.useRealTimers())

const entries = async () =>
  within(await screen.findByRole('list', { name: 'Timeline entries' })).getAllByRole('listitem')

it('mixes activities and stage changes in the order given', async () => {
  open([change, activity(), activity({ id: 2, type: 'Note', description: null })])
  const [first, second, third] = await entries()
  expect(first).toHaveTextContent('Moved from Proposal to Negotiation')
  expect(second).toHaveTextContent('Talked prices')
  expect(third).toHaveTextContent('Note')
})

it('offers edit and delete on activities only', async () => {
  open([change, activity()])
  const [first, second] = await entries()
  expect(within(first!).queryAllByRole('button')).toHaveLength(0)
  expect(within(second!).getByRole('button', { name: 'Edit Talked prices' })).toBeVisible()
  expect(within(second!).getByRole('button', { name: 'Delete Talked prices' })).toBeVisible()
})

it("names each entry's deal on a contact's page only", async () => {
  const { unmount } = open([change], {}, 'contact')
  expect(await screen.findByRole('link', { name: 'Ward scheduling' })).toHaveAttribute('href', '/deals/7')
  unmount()
  open([change])
  await entries()
  expect(screen.queryByRole('link', { name: 'Ward scheduling' })).toBeNull()
})

it('logs an activity as happening now, then clears the form', async () => {
  const { api, user } = open([], { 'POST /activities': { status: 201 } })
  expect(await screen.findByText(/^Nothing here yet/)).toBeVisible()
  await user.click(screen.getByLabelText('Email'))
  await user.type(screen.getByLabelText('Description'), 'Sent the price list')
  fireEvent.change(screen.getByLabelText('Follow-up date'), { target: { value: '2030-01-02' } })
  const before = Date.now()
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  expect(await screen.findByText('Email logged')).toBeVisible()
  const { occurred_at, ...body } = api.sent('POST')[0]!.body
  expect(body).toEqual({
    type: 'Email',
    description: 'Sent the price list',
    follow_up_date: '2030-01-02',
    done: false,
    deal_id: 7,
  })
  expect(Date.parse(String(occurred_at))).toBeGreaterThanOrEqual(before)
  expect(screen.getByLabelText('Description')).toHaveValue('')
  expect(screen.getByLabelText('Note')).toBeChecked()
})

const timeField = () => screen.getByLabelText('When it happened')
const HOUR = 3_600_000

it('keeps the time up to date until it is typed, and saves the time shown', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  const { api, user } = open([], { 'POST /activities': { status: 201 } })
  act(() => void vi.advanceTimersByTime(HOUR))
  expect(timeField()).toHaveValue(momentToInput(new Date()))
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(api.sent('POST')).toHaveLength(1))
  expect(momentToInput(new Date(String(api.sent('POST')[0]!.body.occurred_at)))).toBe(momentToInput(new Date()))
})

it('saves a typed time even when it is the one the form started with', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  const { api, user } = open([], { 'POST /activities': { status: 201 } })
  const start = momentToInput(new Date())
  fireEvent.change(timeField(), { target: { value: '2026-01-02T09:00' } })
  fireEvent.change(timeField(), { target: { value: start } })
  act(() => void vi.advanceTimersByTime(HOUR))
  expect(timeField()).toHaveValue(start)
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(api.sent('POST')).toHaveLength(1))
  expect(momentToInput(new Date(String(api.sent('POST')[0]!.body.occurred_at)))).toBe(start)
  // The next activity starts as now again.
  await waitFor(() => expect(timeField()).toHaveValue(momentToInput(new Date())))
})

it('refuses a time in the future', async () => {
  const { api, user } = open([])
  const tomorrow = localDate(new Date(Date.now() + 86_400_000))
  fireEvent.change(screen.getByLabelText('When it happened'), { target: { value: `${tomorrow}T09:00` } })
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  expect(await screen.findByText(/^This can't be in the future/)).toBeVisible()
  expect(api.sent('POST')).toHaveLength(0)
})

it('edits an activity without disturbing its time', async () => {
  const { api, user } = open([activity({ follow_up_date: '2026-05-10' })], { 'PATCH /activities/1': {} })
  await user.click(await screen.findByRole('button', { name: 'Edit Talked prices' }))
  const panel = within(screen.getByRole('dialog', { name: 'Edit activity' }))
  await user.click(panel.getByLabelText('Follow-up is done'))
  await user.click(panel.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(api.sent('PATCH')).toHaveLength(1))
  expect(api.sent('PATCH')[0]!.body).toEqual({
    type: 'Call',
    description: 'Talked prices',
    follow_up_date: '2026-05-10',
    done: true,
  })
})

it('labels follow-ups and marks them done', async () => {
  const { api, user } = open(
    [
      activity({ id: 1, description: 'Late', follow_up_date: '2026-05-10', days_overdue: 3 }),
      activity({ id: 2, description: 'Now', follow_up_date: todayDate() }),
      activity({ id: 3, description: 'Later', follow_up_date: '2099-05-10' }),
      activity({ id: 4, description: 'Finished', follow_up_date: '2020-05-10', done: true }),
    ],
    { 'PATCH /activities/1': {}, 'PATCH /activities/4': {} },
  )
  const [late, now, later, finished] = await entries()
  expect(late).toHaveTextContent('Overdue 3 days')
  expect(now).toHaveTextContent('Today')
  expect(later).toHaveTextContent('10 May 2099')
  expect(finished).toHaveTextContent('Follow-up done')
  await user.click(within(late!).getByRole('checkbox'))
  await waitFor(() => expect(api.sent('PATCH')[0]).toMatchObject({ path: '/activities/1', body: { done: true } }))
  await user.click(within(finished!).getByRole('checkbox'))
  await waitFor(() => expect(api.sent('PATCH')[1]).toMatchObject({ path: '/activities/4', body: { done: false } }))
})

it('asks before deleting, and mentions the follow-up', async () => {
  const { api, user } = open([activity({ follow_up_date: '2026-05-10' })], {
    'DELETE /activities/1': () => ({ status: 204 }),
  })
  await user.click(await screen.findByRole('button', { name: 'Delete Talked prices' }))
  const dialog = screen.getByRole('alertdialog', { name: 'Delete this call?' })
  expect(dialog).toHaveTextContent('Its follow-up for 10 May 2026 will be deleted too.')
  await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText('Activity deleted')).toBeVisible()
  expect(api.sent('DELETE')).toHaveLength(1)
})

it('says who logged each activity (A7)', async () => {
  open([activity({ added_by: 'Ana Lee' }), activity({ id: 2, description: 'Sample', added_by: null })])
  const [first, second] = await entries()
  expect(first).toHaveTextContent('Logged by Ana Lee')
  expect(second).toHaveTextContent('Logged by Sample data')
})
