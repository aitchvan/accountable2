/** Up to four round amounts for the side of a chart, from zero to at least the largest value. */
export function moneyTicks(largestCents: number): number[] {
  if (largestCents <= 0) return [0]
  // Whole dollars, because the amounts are written without cents.
  const third = Math.max(100, largestCents / 3)
  const size = 10 ** Math.floor(Math.log10(third))
  const step = [1, 2, 4, 5, 10].map((each) => each * size).find((each) => each >= third - 1e-6)!
  const ticks = [0]
  while (ticks.at(-1)! < largestCents) ticks.push(ticks.at(-1)! + step)
  return ticks
}
