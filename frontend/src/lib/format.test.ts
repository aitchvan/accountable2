import { describe, expect, it } from 'vitest'
import {
  daysBetween,
  formatDate,
  formatFullMoment,
  formatMoment,
  money,
  monthName,
  momentToInput,
  plural,
  shortDate,
  shortMoney,
} from './format'

describe('money', () => {
  it('shows cents only when there are any', () => {
    expect(money(1_250_000)).toBe('$12,500')
    expect(money(1_250_050)).toBe('$12,500.50')
    expect(money(0)).toBe('$0')
  })
  it('rounds a part of a cent', () => {
    expect(money(1234.5)).toBe('$12.35')
    expect(money(9999.6)).toBe('$100')
  })
  it('has a short form', () => {
    expect(shortMoney(0)).toBe('$0')
    expect(shortMoney(95_000)).toBe('$950')
    expect(shortMoney(100_000)).toBe('$1K')
    expect(shortMoney(150_000)).toBe('$1.5K')
    expect(shortMoney(999_900)).toBe('$10K')
    expect(shortMoney(9_640_000)).toBe('$96K')
    expect(shortMoney(99_950_000)).toBe('$1M')
    expect(shortMoney(174_660_000)).toBe('$1.75M')
    expect(shortMoney(120_000_000)).toBe('$1.2M')
    expect(shortMoney(1_000_000_000)).toBe('$10M')
  })
})

describe('dates', () => {
  it('writes the day first', () => {
    expect(formatDate('2026-12-01')).toBe('1 Dec 2026')
    expect(monthName('2026-02')).toBe('Feb')
  })
  it('leaves out this year when short', () => {
    expect(shortDate('2026-12-23', '2026-12-21')).toBe('23 Dec')
    expect(shortDate('2027-01-05', '2026-12-21')).toBe('5 Jan 2027')
  })
  it('gives the time only for today', () => {
    expect(formatMoment(new Date(2026, 11, 21, 9, 5).toISOString(), '2026-12-21')).toBe('Today, 09:05')
    expect(formatMoment(new Date(2026, 11, 18, 9, 5).toISOString(), '2026-12-21')).toBe('18 Dec')
    expect(formatFullMoment(new Date(2026, 11, 18, 9, 5).toISOString())).toBe('18 Dec 2026, 09:05')
    expect(momentToInput(new Date(2026, 0, 2, 3, 4))).toBe('2026-01-02T03:04')
  })
  it('counts days across months, years and clock changes', () => {
    expect(daysBetween('2026-12-09', '2026-12-21')).toBe(12)
    expect(daysBetween('2027-12-31', '2028-03-01')).toBe(61)
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })
})

it('counts things', () => {
  expect(plural(1, 'deal')).toBe('1 deal')
  expect(plural(0, 'deal')).toBe('0 deals')
})
