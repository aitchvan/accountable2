import type { Page } from '@playwright/test'
import type { Contact, Deal } from '../frontend/src/api/types'
import { expect, test } from './fixtures'
import { expectMessage, panel, save, select } from './helpers'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const thisMonth = () => `${MONTHS[new Date().getMonth()]} ${new Date().getFullYear()}`

const headline = (page: Page) => page.getByRole('definition').allInnerTexts()
const chart = (page: Page, caption: string | RegExp) => page.getByRole('table', { name: caption }).getByRole('row')
const followUps = (page: Page) => page.getByRole('list', { name: 'Follow-ups to do' }).getByRole('listitem')
const go = (page: Page, section: string) => page.getByRole('navigation').getByRole('link', { name: section }).click()

const dollars = (cents: number) => {
  const digits = cents % 100 === 0 ? 0 : 2
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}
const sum = (deals: Deal[], figure = (deal: Deal) => deal.value_cents) =>
  deals.reduce((total, deal) => total + figure(deal), 0)

test.beforeEach(async ({ server, page }) => {
  server.seed()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible()
})

test('every figure matches the saved deals', async ({ page, server }) => {
  const deals = await server.api<Deal[]>('GET', '/deals')
  const open = deals.filter((deal) => !['Won', 'Lost'].includes(deal.stage))
  const month = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  const won = deals.filter((deal) => deal.stage === 'Won' && deal.close_date?.startsWith(month))
  const worth = Math.round(sum(open, (deal) => (deal.value_cents * deal.probability) / 100))
  expect(await headline(page)).toEqual([dollars(sum(open)), dollars(worth), dollars(sum(won)), String(won.length)])

  const band = page.getByRole('region', { name: 'Open pipeline by stage' }).getByRole('link')
  for (const [index, stage] of ['New', 'Qualified', 'Proposal', 'Negotiation'].entries()) {
    await expect(band.nth(index)).toContainText(`${stage}${dollars(sum(open.filter((deal) => deal.stage === stage)))}`)
  }
  await expect(chart(page, 'Revenue won by month')).toHaveCount(13)
  await expect(chart(page, 'Revenue won by month').last()).toHaveText(`${thisMonth()}${dollars(sum(won))}`)
  await expect(chart(page, 'Deals won by month').last()).toHaveText(`${thisMonth()}${won.length}`)
  const allWon = deals.filter((deal) => deal.stage === 'Won')
  await expect(chart(page, /that reached each stage/).last()).toHaveText(`Won${dollars(sum(allWon))}${allWon.length}`)
})

test('winning a deal elsewhere changes the figures', async ({ page, server }) => {
  const [open, , won, count] = await headline(page)
  const cents = (text: string) => Math.round(Number(text.replace(/[$,]/g, '')) * 100)
  const deal = (await server.api<Deal[]>('GET', '/deals')).find((each) => each.stage === 'Proposal')!
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await select(page, 'Stage', 'Won')
  await save(page, 'Save', 'Deal saved')
  await go(page, 'Dashboard')
  await expect(page.getByRole('definition').last()).toHaveText(String(Number(count) + 1))
  const after = await headline(page)
  expect(after[0]).toBe(dollars(cents(open!) - deal.value_cents))
  expect(after[2]).toBe(dollars(cents(won!) + deal.value_cents))
  await expect(page.getByRole('list', { name: 'Latest activity' }).getByRole('listitem').first()).toContainText(
    `Moved from Proposal to Won${deal.name}Today`,
  )
})

test('a follow-up added elsewhere appears, and marking it done removes it', async ({ page, server }) => {
  const before = await followUps(page).count()
  const [contact] = await server.api<Contact[]>('GET', '/contacts')
  await page.goto(`/contacts/${contact!.id}`)
  await page.getByLabel('Description').fill('Asked about training')
  await page.getByLabel('Follow-up date').fill('2020-02-03')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await expectMessage(page, 'Note logged')
  await go(page, 'Dashboard')
  await expect(followUps(page)).toHaveCount(before + 1)
  // The most overdue comes first.
  await expect(followUps(page).first()).toContainText(/^Asked about training.*Overdue [\d,]+ days$/)
  await followUps(page).first().getByRole('checkbox').click()
  await expectMessage(page, 'Follow-up done')
  await expect(followUps(page)).toHaveCount(before)
  await page.reload()
  await expect(followUps(page)).toHaveCount(before)
  await expect(page.getByRole('checkbox', { name: /Asked about training/ })).toHaveCount(0)
})

test('the revenue chart shows at 1280 by 800 without scrolling', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Revenue won, last 12 months' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('region', { name: 'Deals won' })).toBeInViewport({ ratio: 1 })
})

test('charts give exact figures on hover', async ({ page }) => {
  const revenue = page.getByRole('region', { name: 'Revenue won, last 12 months' })
  const box = (await revenue.boundingBox())!
  await page.mouse.move(box.x + box.width - 60, box.y + 200)
  const exact = await chart(page, 'Revenue won by month').last().getByRole('cell').innerText()
  await expect(revenue.getByText(`${exact} won`)).toBeVisible()

  const bars = page.getByRole('region', { name: 'Deals won' })
  const barsBox = (await bars.boundingBox())!
  await page.mouse.move(barsBox.x + barsBox.width - 35, barsBox.y + 200)
  await expect(bars.getByText(/^\d+ deals? won$/)).toBeVisible()

  const funnel = page.getByRole('region', { name: 'Sales funnel' })
  await funnel.locator('svg').first().hover()
  await expect(funnel.getByText(/^\d+ deals, \$[\d,]+$/).first()).toBeVisible()
})

test('entries and the open pipeline lead to their records', async ({ page }) => {
  await followUps(page).first().getByRole('link').click()
  await expect(page.getByRole('region', { name: 'Timeline' })).toBeVisible()
  await page.goBack()
  await page.getByRole('region', { name: 'Open pipeline by stage' }).getByRole('link').first().click()
  await expect(page).toHaveURL('/pipeline')
})

test('a deal can be added from the dashboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Add deal' }).click()
  await panel(page).getByLabel('Name').fill('Fresh deal')
  await save(page, 'Add deal', 'Deal added')
  await expect(page.getByText('18 open deals, 3 late')).toBeVisible()
})
