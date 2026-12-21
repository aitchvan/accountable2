import { expect, test } from './fixtures'
import { names, panel, save } from './helpers'

test.beforeAll(({ server }) => server.seed())

test('the status filter and its counts work and survive a refresh', async ({ page, server }) => {
  const contacts = await server.api<{ name: string; status: string }[]>('GET', '/contacts')
  const customers = contacts.filter((contact) => contact.status === 'Customer')

  await page.goto('/contacts')
  await expect(page.getByRole('button', { name: `All ${contacts.length}` })).toBeVisible()
  await page.getByRole('button', { name: `Customer ${customers.length}` }).click()
  await expect(page.getByRole('rowheader')).toHaveCount(customers.length)
  await page.reload()
  await expect(page.getByRole('rowheader')).toHaveCount(customers.length)
  expect((await names(page)).sort()).toEqual(customers.map((contact) => contact.name).sort())
  await expect(page.getByRole('button', { name: /^Customer/ })).toHaveAttribute('aria-pressed', 'true')
})

test('record pages show and open their linked records', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('link', { name: 'Priya Nandan' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Priya Nandan' })).toBeVisible()

  await page.getByRole('region', { name: 'Deals' }).getByRole('link', { name: 'Ward scheduling' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ward scheduling' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Priya Nandan' })).toBeVisible()

  await page.getByRole('link', { name: 'Corbel Health' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Corbel Health' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Contacts' }).getByRole('listitem')).toHaveCount(3)
  await expect(page.getByRole('region', { name: 'Deals' }).getByRole('listitem')).toHaveCount(4)
})

test("a contact added from an organization's page is linked to it", async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('link', { name: 'Corbel Health' }).click()
  await page.getByRole('button', { name: 'Add contact' }).click()
  await expect(panel(page).getByLabel('Organization')).toHaveText('Corbel Health')
  await panel(page).getByLabel('Name').fill('New Person')
  await save(page, 'Add contact', 'Contact added')
  await page.reload()
  await expect(page.getByRole('region', { name: 'Contacts' }).getByRole('link', { name: 'New Person' })).toBeVisible()
})
