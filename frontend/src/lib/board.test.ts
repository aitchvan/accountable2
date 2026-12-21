import { expect, it } from 'vitest'
import type { Deal, Stage } from '../api/types'
import { deal } from '../test/app'
import { applyMove, isSameCard, toColumns } from './board'
import { OPEN_STAGES, totals } from './deals'

const DEALS = [
  deal({ id: 1, stage: 'New', position: 0, value_cents: 10_001, probability: 10 }),
  deal({
    id: 2,
    stage: 'New',
    position: 1,
    value_cents: 20_000,
    probability: 35,
    close_date: '2026-12-01',
    is_late: true,
    days_late: 20,
  }),
  deal({ id: 3, stage: 'New', position: 2, value_cents: 30_000 }),
  deal({ id: 4, stage: 'Proposal', position: 5, value_cents: 40_000, probability: 50 }),
]
const ids = (deals: Deal[], stage: Stage) => toColumns(deals)[stage].map((each) => each.id)
const find = (deals: Deal[], id: number) => deals.find((each) => each.id === id)!
const TODAY = '2026-12-21'

it.each([
  [3, 1, [3, 1, 2]],
  [1, 3, [2, 1, 3]],
  [1, null, [2, 3, 1]],
  [2, 3, [1, 2, 3]],
])('moves card %i above %s within a column', (id, before_id, expected) => {
  const moved = applyMove(DEALS, { id, stage: 'New', before_id }, TODAY)
  expect(ids(moved, 'New')).toEqual(expected)
  // Only its place changes.
  expect(find(moved, id).probability).toBe(find(DEALS, id).probability)
})

it('treats a deal as the same card when only its position changed', () => {
  const before = deal({ position: 0 })
  expect(isSameCard(before, { ...before, position: 9 })).toBe(true)
  expect(isSameCard(before, { ...before, name: 'Renamed' })).toBe(false)
  expect(isSameCard(before, { ...before, probability: 99 })).toBe(false)
})

it('moves a card to another column with its usual probability', () => {
  const moved = applyMove(DEALS, { id: 2, stage: 'Proposal', before_id: 4 }, TODAY)
  expect(ids(moved, 'New')).toEqual([1, 3])
  expect(ids(moved, 'Proposal')).toEqual([2, 4])
  expect(find(moved, 2)).toMatchObject({
    stage: 'Proposal',
    probability: 50,
    expected_cents: 10_000,
    is_late: true,
    days_late: 20,
  })
})

it('dates a closed card today, and it stops being late', () => {
  const moved = find(applyMove(DEALS, { id: 2, stage: 'Won', before_id: null }, TODAY), 2)
  expect(moved).toMatchObject({
    probability: 100,
    close_date: TODAY,
    is_late: false,
    days_late: 0,
    expected_cents: 20_000,
  })
  const reopened = find(applyMove([moved], { id: 2, stage: 'New', before_id: null }, '2026-12-23'), 2)
  expect(reopened).toMatchObject({ probability: 10, close_date: TODAY, is_late: true, days_late: 2 })
})

it('changes nothing more when it is applied again', () => {
  const move = { id: 1, stage: 'Proposal' as const, before_id: 4 }
  const once = applyMove(DEALS, move, TODAY)
  expect(applyMove(once, move, TODAY)).toEqual(once)
})

it('ignores a deal that has gone, and goes to the bottom when the card below has', () => {
  expect(applyMove(DEALS, { id: 99, stage: 'New', before_id: null }, TODAY)).toBe(DEALS)
  expect(ids(applyMove(DEALS, { id: 1, stage: 'Proposal', before_id: 99 }, TODAY), 'Proposal')).toEqual([4, 1])
})

it('adds up exactly, for open deals only', () => {
  const open = (deals: Deal[]) => totals(deals.filter((each) => OPEN_STAGES.includes(each.stage)))
  expect(open(DEALS)).toEqual({ count: 4, value: 100_001, expected: 31_000.1 })
  expect(open(applyMove(DEALS, { id: 4, stage: 'Won', before_id: null }, TODAY))).toEqual({
    count: 3,
    value: 60_001,
    expected: 11_000.1,
  })
})
