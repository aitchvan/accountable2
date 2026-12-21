import type { Page } from '@playwright/test'
import type { Deal } from '../frontend/src/api/types'
import { expect, test } from './fixtures'
import { expectMessage, panel, save } from './helpers'

const column = (page: Page, stage: string) => page.getByRole('region', { name: stage, exact: true })
const cards = (page: Page, stage: string) => column(page, stage).getByRole('link')
const card = (page: Page, name: string) => page.getByRole('listitem').filter({ has: page.getByRole('link', { name }) })
const boardTotals = (page: Page) => page.getByRole('definition').allInnerTexts()

/** Drags a card with the mouse and holds it over the upper or lower part of another card. */
async function hold(page: Page, name: string, over: string, part: 'top' | 'bottom') {
  const from = (await card(page, name).boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 30)
  await page.mouse.down()
  await page.mouse.move(from.x + 60, from.y + 40, { steps: 3 })
  // Measured now, because lifting the card opens a gap that moves the others.
  const to = (await card(page, over).boundingBox())!
  await page.mouse.move(to.x + 60, to.y + to.height * (part === 'top' ? 0.2 : 0.8), { steps: 8 })
}

test.beforeEach(async ({ server, page }) => {
  server.seed('empty')
  for (const [name, stage, dollars] of [
    ['Charlie', 'New', 3000],
    ['Bravo', 'New', 2000],
    ['Alpha', 'New', 1000],
    ['Yankee', 'Proposal', 500],
    ['Xray', 'Proposal', 400],
  ] as const) {
    await server.api('POST', '/deals', { name, stage, value_cents: dollars * 100 })
  }
  await page.goto('/pipeline')
  await expect(cards(page, 'New')).toHaveText(['Alpha', 'Bravo', 'Charlie'])
})

test('dragging to another column changes the stage, probability and totals', async ({ page, server }) => {
  expect(await boardTotals(page)).toEqual(['$6,900', '$1,050'])
  await hold(page, 'Bravo', 'Yankee', 'top')
  await expect(page.locator('[data-gap]')).toBeVisible()
  await page.mouse.up()
  await expect(cards(page, 'Proposal')).toHaveText(['Xray', 'Bravo', 'Yankee'])
  await expect(cards(page, 'New')).toHaveText(['Alpha', 'Charlie'])
  expect(await boardTotals(page)).toEqual(['$6,900', '$1,850'])
  await expect(column(page, 'Proposal')).toContainText('$2,9003 deals$1,450 expected')
  await expect(page).toHaveURL('/pipeline')

  const savedStage = async () => {
    const deals = await server.api<Deal[]>('GET', '/deals')
    return deals.find((deal) => deal.name === 'Bravo')?.stage
  }
  await expect.poll(savedStage).toBe('Proposal')
  await page.reload()
  await expect(cards(page, 'Proposal')).toHaveText(['Xray', 'Bravo', 'Yankee'])
  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  const row = page.getByRole('row').filter({ hasText: 'Bravo' })
  await expect(row).toContainText('Proposal')
  await expect(row).toContainText('50%')
})

test('dragging within a column changes only the place', async ({ page }) => {
  const saved = page.waitForResponse(/\/move$/)
  await hold(page, 'Alpha', 'Charlie', 'bottom')
  await page.mouse.up()
  await expect(cards(page, 'New')).toHaveText(['Bravo', 'Charlie', 'Alpha'])
  await saved
  await page.reload()
  await expect(cards(page, 'New')).toHaveText(['Bravo', 'Charlie', 'Alpha'])
  await hold(page, 'Alpha', 'Bravo', 'top')
  await page.mouse.up()
  await expect(cards(page, 'New')).toHaveText(['Alpha', 'Bravo', 'Charlie'])
})

test('a card can go into an empty column, and winning it dates it today', async ({ page }) => {
  const from = (await card(page, 'Alpha').boundingBox())!
  const to = (await column(page, 'Won').boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 30)
  await page.mouse.down()
  await page.mouse.move(to.x + 60, to.y + 400, { steps: 8 })
  const saved = page.waitForResponse(/\/move$/)
  await page.mouse.up()
  await expect(cards(page, 'Won')).toHaveText(['Alpha'])
  expect(await boardTotals(page)).toEqual(['$5,900', '$950'])
  await saved
  await page.reload()
  await expect(column(page, 'Won')).toContainText(String(new Date().getFullYear()))
})

test('Escape, or dropping outside the board, leaves the card where it was', async ({ page }) => {
  await hold(page, 'Alpha', 'Yankee', 'top')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(cards(page, 'New')).toHaveText(['Alpha', 'Bravo', 'Charlie'])
  await hold(page, 'Alpha', 'Yankee', 'top')
  await page.mouse.move(80, 500, { steps: 4 })
  await page.mouse.up()
  await expect(cards(page, 'New')).toHaveText(['Alpha', 'Bravo', 'Charlie'])
  await expect(page).toHaveURL('/pipeline')
})

test('a card can be grabbed the moment the mouse reaches it', async ({ page }) => {
  const from = (await card(page, 'Alpha').boundingBox())!
  const to = (await column(page, 'Won').boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 30)
  await page.mouse.down()
  await page.mouse.move(to.x + 60, to.y + 400)
  await expect(page.locator('[data-gap]')).toBeVisible()
  await page.mouse.move(to.x + 62, to.y + 402)
  await page.mouse.up()
  await expect(cards(page, 'Won')).toHaveText(['Alpha'])
})

test('a card moves with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Move Alpha' }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByText('Proposal, position 2 of 3.')).toBeAttached()
  const saved = page.waitForResponse(/\/move$/)
  await page.keyboard.press('Space')
  await expect(cards(page, 'Proposal')).toHaveText(['Xray', 'Alpha', 'Yankee'])
  await expect(page.getByRole('button', { name: 'Move Alpha' })).toBeFocused()
  await saved
  await page.reload()
  await expect(cards(page, 'Proposal')).toHaveText(['Xray', 'Alpha', 'Yankee'])
})

test('many quick moves end up the same on the board and in the database', async ({ page, server }) => {
  for (const name of ['Alpha', 'Bravo', 'Charlie', 'Alpha']) {
    await page.getByRole('button', { name: `Move ${name}` }).focus()
    for (const key of ['Space', 'ArrowRight', 'ArrowUp', 'Space']) await page.keyboard.press(key)
  }
  const shown = await Promise.all(['New', 'Qualified', 'Proposal'].map((stage) => cards(page, stage).allInnerTexts()))
  const inDatabase = async () => {
    const deals = await server.api<Deal[]>('GET', '/deals')
    return ['New', 'Qualified', 'Proposal'].map((stage) =>
      deals.filter((deal) => deal.stage === stage).map((deal) => deal.name),
    )
  }
  await expect.poll(inDatabase).toEqual(shown)
  await page.reload()
  await expect(cards(page, 'Qualified')).toHaveText(shown[1]!)
})

test.describe('when saving fails', () => {
  test.use({ allowedErrors: [/500/] })
  test('the card goes back, with a message', async ({ page }) => {
    await page.route('**/move', (route) => route.fulfill({ status: 500 }))
    await hold(page, 'Alpha', 'Yankee', 'top')
    await page.mouse.up()
    await expectMessage(page, /^Couldn't move the deal/)
    await expect(cards(page, 'New')).toHaveText(['Alpha', 'Bravo', 'Charlie'])
    expect(await boardTotals(page)).toEqual(['$6,900', '$1,050'])
  })
})

test('a deal added in a column starts at that stage, on top', async ({ page }) => {
  await page.getByRole('button', { name: 'Add deal to Proposal' }).click()
  await expect(panel(page).getByLabel('Stage')).toHaveText('Proposal')
  await panel(page).getByLabel('Name').fill('Zulu')
  await panel(page).getByLabel('Expected close date').fill('2020-01-01')
  await save(page, 'Add deal', 'Deal added')
  await expect(cards(page, 'Proposal')).toHaveText(['Zulu', 'Xray', 'Yankee'])
  await expect(card(page, 'Zulu')).toContainText(/Late [\d,]+ days/)
  await page.reload()
  await expect(cards(page, 'Proposal')).toHaveText(['Zulu', 'Xray', 'Yankee'])
})

test('clicking a card opens the deal', async ({ page }) => {
  await card(page, 'Bravo').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bravo' })).toBeVisible()
})

test('six columns fit without scrolling sideways', async ({ page, server }) => {
  server.seed()
  await page.reload()
  await expect(cards(page, 'Won')).toHaveCount(28)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(column(page, 'Lost')).toBeInViewport({ ratio: 1 })
})
