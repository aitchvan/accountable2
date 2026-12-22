import { expect, test } from './fixtures'

test.beforeEach(async ({ server }) => {
  server.seed('empty')
  const organization = await server.api('POST', '/organizations', { name: 'Halden Freight' })
  const contact = await server.api('POST', '/contacts', { name: 'Ana Halden', organization_id: organization.id })
  await server.api('POST', '/deals', {
    name: 'Halden depot upgrade',
    organization_id: organization.id,
    contact_id: contact.id,
  })
})

test('finds an organization, a contact and a deal by part of a name, in any case', async ({ page }) => {
  await page.goto('/')
  const box = page.getByRole('searchbox', { name: 'Search' })
  await box.fill('HALD')
  const results = page.getByRole('region', { name: 'Search results' })
  await expect(results.getByRole('heading', { name: 'Organizations (1)' })).toBeVisible()
  await expect(results.getByRole('heading', { name: 'Contacts (1)' })).toBeVisible()
  await expect(results.getByRole('heading', { name: 'Deals (1)' })).toBeVisible()
  await expect(results.getByRole('link', { name: /Ana Halden/ })).toContainText('Halden Freight')
})

test('choosing a result opens its record page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Search' }).fill('halden depot')
  await page.getByRole('link', { name: /Halden depot upgrade/ }).click()
  await expect(page).toHaveURL(/\/deals\/\d+$/)
  await expect(page.getByRole('heading', { name: 'Halden depot upgrade' })).toBeVisible()
})

test('with no match, the results say so, and the button clears the search', async ({ page }) => {
  await page.goto('/')
  const box = page.getByRole('searchbox', { name: 'Search' })
  await box.fill('zzz nothing')
  await expect(page.getByText('No matches for “zzz nothing”. Try part of the name.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(box).toHaveValue('')
  await expect(page.getByRole('region', { name: 'Search results' })).toHaveCount(0)
})
