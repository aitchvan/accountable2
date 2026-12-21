import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { expectMessage, panel } from './helpers'

const entries = (page: Page) => page.getByRole('list', { name: 'Timeline entries' }).getByRole('listitem')

for (const kind of ['contact', 'deal'] as const) {
  test(`an activity and follow-up on a ${kind}`, async ({ page, server }) => {
    server.seed('empty')
    const record = await server.api('POST', `/${kind}s`, { name: 'Test record' })
    await server.api('POST', '/activities', {
      type: 'Note',
      description: 'An older note',
      occurred_at: '2026-01-05T10:00:00Z',
      [`${kind}_id`]: record.id,
    })
    await page.goto(`/${kind}s/${record.id}`)

    await page.getByText('Call', { exact: true }).click()
    await page.getByLabel('Description').fill('Asked about training')
    await page.getByLabel('Follow-up date').fill('2020-03-04')
    await page.getByRole('button', { name: 'Log activity' }).click()
    await expectMessage(page, 'Call logged')
    await page.reload()
    await expect(entries(page)).toHaveCount(2)
    await expect(entries(page).nth(0)).toContainText('Asked about training')
    await expect(entries(page).nth(0)).toContainText(/Overdue [\d,]+ days/)
    await expect(entries(page).nth(1)).toContainText('An older note')

    await page.getByRole('button', { name: 'Edit Asked about training' }).click()
    await panel(page).getByLabel('Description').fill('Asked about prices')
    await panel(page).getByRole('button', { name: 'Save' }).click()
    await expectMessage(page, 'Activity saved')
    await page.reload()
    await expect(entries(page).nth(0)).toContainText('Asked about prices')

    await entries(page).nth(0).getByRole('checkbox').click()
    await expectMessage(page, 'Follow-up done')
    await page.reload()
    await expect(entries(page).nth(0).getByRole('checkbox')).toBeChecked()
    await entries(page).nth(0).getByRole('checkbox').click()
    await expect(entries(page).nth(0)).toContainText(/Overdue/)

    await page.getByRole('button', { name: 'Delete Asked about prices' }).click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expectMessage(page, 'Activity deleted')
    await page.reload()
    await expect(entries(page)).toHaveCount(1)
  })
}

test("a deal's activity and stage change show on its main contact", async ({ page, server }) => {
  server.seed('empty')
  const contact = await server.api('POST', '/contacts', { name: 'Ana Lee' })
  const deal = await server.api('POST', '/deals', { name: 'New website', contact_id: contact.id })
  await page.goto(`/deals/${deal.id}`)
  await page.getByLabel('Description').fill('They want it by spring')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await expectMessage(page, 'Note logged')
  await page.getByRole('combobox', { name: 'Stage' }).click()
  await page.getByRole('option', { name: 'Proposal' }).click()
  await expect(entries(page).nth(0)).toContainText('Moved from New to Proposal')

  await page.getByRole('link', { name: 'Ana Lee' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ana Lee' })).toBeVisible()
  await expect(entries(page).nth(0)).toContainText('Moved from New to Proposal')
  await expect(entries(page).nth(1)).toContainText('They want it by spring')
  await expect(entries(page).nth(1).getByRole('link', { name: 'New website' })).toBeVisible()
})
