import { expect, test } from './fixtures'
import { expectMessage } from './helpers'

test.beforeEach(({ server }) => server.seed('empty'))

test('winning a deal dates it, makes a customer and adds the entry', async ({ page, server }) => {
  const contact = await server.api('POST', '/contacts', { name: 'Ana Lee' })
  const deal = await server.api('POST', '/deals', {
    name: 'New website',
    contact_id: contact.id,
    value_cents: 500_000,
    close_date: '2040-01-01',
    stage: 'Negotiation',
  })
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('combobox', { name: 'Stage' }).click()
  await page.getByRole('option', { name: 'Won' }).click()
  await expectMessage(page, 'Moved to Won')
  await page.reload()

  const today = await page.evaluate(() => {
    const now = new Date()
    const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[now.getMonth()]
    return `${now.getDate()} ${month} ${now.getFullYear()}`
  })
  const details = page.getByRole('region', { name: 'Details' })
  await expect(details).toContainText(`Close date${today}`)
  await expect(details).toContainText('Probability100%')
  await expect(page.getByText('Moved from Negotiation to Won')).toBeVisible()

  await page.getByRole('link', { name: 'Ana Lee' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ana Lee' })).toBeVisible()
  await expect(page.getByText('Customer', { exact: true })).toBeVisible()
})

test('deleting an organization keeps its contacts and deals', async ({ page, server }) => {
  const organization = await server.api('POST', '/organizations', { name: 'Halden Freight' })
  await server.api('POST', '/contacts', { name: 'Ana Lee', organization_id: organization.id })
  await server.api('POST', '/deals', { name: 'New website', organization_id: organization.id })
  await page.goto(`/organizations/${organization.id}`)
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toContainText(
    'Its 1 contact and 1 deal will be kept, with no organization.',
  )
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL('/organizations')
  await expect(page.getByText('No organizations yet')).toBeVisible()

  await page.getByRole('link', { name: 'Contacts' }).click()
  await page.getByRole('link', { name: 'Ana Lee' }).click()
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('OrganizationNot set')
  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  await expect(page.getByRole('link', { name: 'New website' })).toBeVisible()
})

test.describe('a deleted record', () => {
  test.use({ allowedErrors: [/404/] })
  test('has a page that says so and leads back', async ({ page, server }) => {
    const deal = await server.api('POST', '/deals', { name: 'New website' })
    await server.api('DELETE', `/deals/${deal.id}`)
    await page.goto(`/deals/${deal.id}`)
    await expect(page.getByText("This deal doesn't exist.")).toBeVisible()
    await page.getByRole('link', { name: 'Go to deals' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeVisible()
  })
})
