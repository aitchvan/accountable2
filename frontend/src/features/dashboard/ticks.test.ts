import { expect, it } from 'vitest'
import { moneyTicks } from './ticks'

it.each([
  [0, [0]],
  [1, [0, 100]],
  [11_200_000, [0, 4_000_000, 8_000_000, 12_000_000]],
  [12_000_000, [0, 4_000_000, 8_000_000, 12_000_000]],
  [12_000_001, [0, 5_000_000, 10_000_000, 15_000_000]],
  [450_000, [0, 200_000, 400_000, 600_000]],
])('covers %i cents with round amounts', (largest, ticks) => {
  expect(moneyTicks(largest)).toEqual(ticks)
})
