import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

// G7: with 500 of each record, every screen is usable within a second, and searching, sorting and
// dragging show no visible delay. This runs on its own, after the other tests.

const USABLE = 1000
const NO_DELAY = 200

test.beforeAll(({ server }) => server.fill())

async function timed(action: () => Promise<unknown>, done: Locator): Promise<number> {
  const start = performance.now()
  await action()
  await done.waitFor()
  return Math.round(performance.now() - start)
}

/** The longest time the page took to draw after any key or click since the last call. */
const watchDelays = (page: Page) =>
  page.evaluate(() => {
    const seen: number[] = []
    Object.assign(window, { delays: seen })
    new PerformanceObserver((list) => seen.push(...list.getEntries().map((entry) => entry.duration))).observe({
      type: 'event',
      durationThreshold: 16,
    } as PerformanceObserverInit)
  })
const longestDelay = (page: Page) =>
  page.evaluate(() => Math.max(0, ...(window as unknown as { delays: number[] }).delays.splice(0)))

const SCREENS = [
  { path: '/', section: 'Dashboard', ready: (page: Page) => page.locator('.recharts-area-curve') },
  {
    path: '/organizations',
    section: 'Organizations',
    ready: (page: Page) => page.getByRole('link', { name: 'Organization 10', exact: true }),
  },
  {
    path: '/contacts',
    section: 'Contacts',
    ready: (page: Page) => page.getByRole('link', { name: 'Contact 10', exact: true }),
  },
  { path: '/deals', section: 'Deals', ready: (page: Page) => page.getByRole('link', { name: 'Deal number 299' }) },
  {
    path: '/pipeline',
    section: 'Pipeline',
    ready: (page: Page) => page.getByRole('link', { name: 'Deal number 500' }),
  },
]

for (const { path, section, ready } of SCREENS) {
  test(`${section} is usable within a second`, async ({ page }) => {
    await page.goto('/nowhere')
    const opened = await timed(() => page.goto(path), ready(page))
    // Every row is drawn soon after the ones on screen.
    if (path.length > 1 && path !== '/pipeline') await expect(page.getByRole('rowheader')).toHaveCount(500)
    await page.goto('/nowhere')
    const clicked = await timed(
      () => page.getByRole('navigation').getByRole('link', { name: section }).click(),
      ready(page),
    )
    console.log(`${section}: ${opened} ms from its address, ${clicked} ms from the sidebar`)
    expect(opened).toBeLessThan(USABLE)
    expect(clicked).toBeLessThan(USABLE)
  })
}

test('searching and sorting show no delay', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'Deal number 500' }).waitFor()
  await watchDelays(page)
  const box = page.getByRole('searchbox', { name: 'Search deals' })
  await box.pressSequentially('number 4', { delay: 60 })
  await expect(page.getByText('111 of 500 deals')).toBeVisible()
  const search = await longestDelay(page)
  await box.fill('')
  await expect(page.getByText('500 deals', { exact: true })).toBeVisible()
  await longestDelay(page)
  await page.getByRole('button', { name: 'Value', exact: true }).click()
  await expect(page.getByRole('rowheader').first()).toHaveText('Deal number 1')
  await page.waitForTimeout(300)
  const sort = await longestDelay(page)
  console.log(`Search: ${search} ms at most for a key. Sort: ${sort} ms`)
  expect(search).toBeLessThan(NO_DELAY)
  expect(sort).toBeLessThan(NO_DELAY)
})

test('the top bar finds records within a second', async ({ page }) => {
  await page.goto('/')
  await page.locator('.recharts-area-curve').waitFor()
  const box = page.getByRole('searchbox', { name: 'Search', exact: true })
  const found = await timed(() => box.fill('number 4'), page.getByRole('heading', { name: 'Deals (111)' }))
  console.log(`Top bar search: ${found} ms`)
  expect(found).toBeLessThan(USABLE)
})

test('dragging shows no delay', async ({ page }) => {
  await page.goto('/pipeline')
  const cards = page.getByRole('region', { name: 'New' }).getByRole('listitem')
  await cards.first().waitFor()
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => {
    const longest: Record<string, number> = {}
    let last = performance.now()
    const tick = (now: number) => {
      const { phase } = document.documentElement.dataset
      if (phase) longest[phase] = Math.max(longest[phase] ?? 0, now - last)
      last = now
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    Object.assign(window, { longest })
  })
  const during = (phase: string) => page.evaluate((name) => void (document.documentElement.dataset.phase = name), phase)

  // One slow frame can be the computer's doing, so take the middle one of three drags.
  const rounds: Record<string, number>[] = []
  for (let round = 0; round < 3; round++) {
    const from = (await cards.nth(1).boundingBox())!
    await during('lift')
    await page.mouse.move(from.x + 40, from.y + 30)
    await page.mouse.down()
    await page.mouse.move(from.x + 60, from.y + 40)
    // Make sure there really is a drag to measure.
    await expect(page.locator('[data-gap]')).toBeVisible()
    await during('move')
    for (let step = 1; step <= 40; step++) {
      await page.mouse.move(from.x + 40 + step * 10, from.y + 30 + (step % 20) * 15)
      await page.waitForTimeout(8)
    }
    await during('drop')
    const saved = page.waitForResponse(/\/move$/)
    await page.mouse.up()
    await expect(page.locator('[data-gap]')).toBeHidden()
    await during('save')
    await saved
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(300)
    rounds.push(
      await page.evaluate(() => {
        const { longest } = window as unknown as { longest: Record<string, number> }
        const copy = { ...longest }
        for (const phase in longest) delete longest[phase]
        return copy
      }),
    )
  }
  for (const phase of ['lift', 'move', 'drop', 'save']) {
    const times = rounds.map((round) => Math.round(round[phase] ?? 0)).sort((a, b) => a - b)
    console.log(`Longest frame to ${phase}: ${times.join(', ')} ms`)
    expect(times[1], phase).toBeLessThan(NO_DELAY)
  }
})
