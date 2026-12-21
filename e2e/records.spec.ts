import { expect, test } from './fixtures'
import { expectMessage, names, panel, pick, row, save, select } from './helpers'

test.beforeAll(({ server }) => server.seed())

test('an organization is added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await panel(page).getByLabel('Name').fill('Zephyr Marine')
  await panel(page).getByLabel('Website').fill('zephyr.example.com')
  await panel(page).getByLabel('Industry').fill('Shipping')
  await save(page, 'Add organization', 'Organization added')
  await page.reload()

  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(page.getByRole('rowheader').first()).toHaveText('Zephyr Marine')
  await page.getByLabel('Search organizations').fill('SHIPPING')
  await expect(page.getByRole('rowheader')).toHaveText(['Zephyr Marine'])
  await page.waitForURL(/search=SHIPPING/)
  await page.reload()
  await expect(page.getByRole('rowheader')).toHaveText(['Zephyr Marine'])
  await expect(row(page, 'Zephyr').getByRole('link', { name: 'zephyr.example.com' })).toHaveAttribute(
    'href',
    'https://zephyr.example.com/',
  )

  await page.getByRole('button', { name: 'Edit Zephyr Marine' }).click()
  await panel(page).getByLabel('Name').fill('Zephyr Shipping')
  await save(page, 'Save', 'Organization saved')
  await page.reload()

  await page.getByRole('button', { name: 'Delete Zephyr Shipping' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('Nothing else will be affected')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.reload()
  await expect(page.getByRole('rowheader')).toHaveText(['Zephyr Shipping'])
  await page.getByRole('button', { name: 'Delete Zephyr Shipping' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expectMessage(page, 'Organization deleted')
  await page.reload()
  await expect(page.getByText('No organizations match')).toBeVisible()
})

test('a contact is added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await panel(page).getByLabel('Name').fill('Aaron Aardvark')
  await panel(page).getByLabel('Email').fill('aaron')
  await panel(page).getByRole('button', { name: 'Add contact' }).click()
  await expect(panel(page).getByText(/^Enter an email address/)).toBeVisible()
  await panel(page).getByLabel('Email').fill('aaron@example.com')
  await pick(page, 'Organization', 'Corbel Health')
  await save(page, 'Add contact', 'Contact added')
  await page.reload()

  await expect(page.getByRole('rowheader').first()).toHaveText('Aaron Aardvark')
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(page.getByRole('rowheader').last()).toHaveText('Aaron Aardvark')
  await page.getByLabel('Search contacts').fill('aardvark')
  await expect(page.getByRole('rowheader')).toHaveText(['Aaron Aardvark'])
  await expect(row(page, 'Aardvark')).toContainText('Corbel Health')
  await expect(row(page, 'Aardvark')).toContainText('Lead')

  await page.getByRole('button', { name: 'Edit Aaron Aardvark' }).click()
  await select(page, 'Status', 'Qualified')
  await save(page, 'Save', 'Contact saved')
  await page.reload()
  await expect(row(page, 'Aardvark')).toContainText('Qualified')

  await page.getByRole('button', { name: 'Delete Aaron Aardvark' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expectMessage(page, 'Contact deleted')
  await page.goto('/contacts')
  await expect(page.getByRole('rowheader').first()).toBeVisible()
  expect(await names(page)).not.toContain('Aaron Aardvark')
})

test('a deal is added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await panel(page).getByLabel('Name').fill('Harbor survey')
  await pick(page, 'Main contact', 'Priya Nandan')
  await expect(panel(page).getByLabel('Organization')).toHaveText('Corbel Health')
  await panel(page).getByLabel('Value in US dollars').fill('1,234.50')
  await panel(page).getByLabel('Expected close date').fill('2020-01-31')
  await save(page, 'Add deal', 'Deal added')
  await page.reload()

  // The earliest close date comes first, and the deal is late.
  await expect(page.getByRole('rowheader').first()).toHaveText('Harbor survey')
  await expect(row(page, 'Harbor survey')).toContainText('$1,234.50')
  await expect(row(page, 'Harbor survey')).toContainText('31 Jan 2020')
  await expect(row(page, 'Harbor survey')).toContainText(/Late [\d,]+ days/)

  await page.getByRole('button', { name: 'Value', exact: true }).click()
  await page.getByRole('button', { name: 'Value', exact: true }).click()
  await expect(page.getByRole('rowheader').first()).toHaveText('Grid reporting suite')
  await page.reload()
  await expect(page.getByRole('rowheader').first()).toHaveText('Grid reporting suite')
  await page.getByLabel('Search deals').fill('harbor')
  await expect(page.getByRole('rowheader')).toHaveText(['Harbor survey'])

  await page.getByRole('button', { name: 'Edit Harbor survey' }).click()
  await select(page, 'Stage', 'Proposal')
  await expect(panel(page).getByLabel(/^Probability/)).toHaveValue('50')
  await save(page, 'Save', 'Deal saved')
  await page.reload()
  await expect(row(page, 'Harbor survey')).toContainText('Proposal')
  await expect(row(page, 'Harbor survey')).toContainText('50%')

  await page.getByRole('button', { name: 'Delete Harbor survey' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('Its 1 stage change will be deleted too')
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expectMessage(page, 'Deal deleted')
  await page.goto('/deals')
  await expect(page.getByRole('rowheader').first()).toBeVisible()
  expect(await names(page)).not.toContain('Harbor survey')
})

test('a form with unsaved changes asks before closing', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await panel(page).getByLabel('Name').fill('Half finished')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(panel(page).getByLabel('Name')).toHaveValue('Half finished')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Discard' }).click()
  await expect(panel(page)).toBeHidden()
})

test('a date that is only partly typed is caught', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await panel(page).getByLabel('Name').fill('Unfinished date')
  await panel(page).getByLabel('Expected close date').pressSequentially('12')
  await panel(page).getByRole('button', { name: 'Add deal' }).click()
  await expect(panel(page).getByText('Enter the whole date, or clear it.')).toBeVisible()
})

test('a confirmation never covers the next form', async ({ page, server }) => {
  server.seed()
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await panel(page).getByLabel('Name', { exact: true }).fill('Rosa Quill')
  await save(page, 'Add contact', 'Contact added')
  await page.getByRole('button', { name: 'Add contact' }).click()
  // Once the panel has finished sliding in.
  await panel(page).evaluate((element) => Promise.all(element.getAnimations().map((each) => each.finished)))
  const message = (await page
    .getByRole('region', { name: /^Notifications/ })
    .getByText('Contact added')
    .locator('..')
    .boundingBox())!
  expect(message.x + message.width).toBeLessThan((await panel(page).boundingBox())!.x)
})
