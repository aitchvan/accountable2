import { expect, test } from './fixtures'
import { panel, save } from './helpers'

test('adding a deal shows who added it, and editing it shows who changed it last', async ({ page, server }) => {
  server.seed('empty')
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await panel(page).getByLabel('Name').fill('Attributed deal')
  await save(page, 'Add deal', 'Deal added')
  await page.getByRole('link', { name: 'Attributed deal' }).click()
  await expect(page.getByText('Added by', { exact: true })).toBeVisible()
  await expect(page.getByText('Test Person', { exact: false }).first()).toBeVisible()
  await expect(page.getByText('Last changed by')).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await panel(page).getByLabel('Name').fill('Attributed deal, edited')
  await save(page, 'Save', 'Deal saved')
  await expect(page.getByText('Last changed by')).toBeVisible()
})

test('a logged activity shows who logged it', async ({ page, server }) => {
  server.seed('empty')
  const contact = await server.api('POST', '/contacts', { name: 'Ana Lee' })
  await server.api('POST', '/activities', {
    type: 'Call',
    description: 'Logged by the test account',
    occurred_at: new Date(Date.now() - 3_600_000).toISOString(),
    contact_id: contact.id,
  })
  await page.goto(`/contacts/${contact.id}`)
  await expect(page.getByText('Logged by Test Person')).toBeVisible()
})

test('sample data shows Sample data instead of a person', async ({ page, server }) => {
  server.seed()
  const [deal] = await server.api<{ id: number }[]>('GET', '/deals')
  await page.goto(`/deals/${deal!.id}`)
  await expect(page.getByText(/^Sample data, \d+ \w+ \d{4}/)).toBeVisible()
  await expect(page.getByText('Last changed by')).toHaveCount(0)
})
