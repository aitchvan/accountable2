import { expect, test } from './fixtures'
import { names, panel, save } from './helpers'

test('changes survive a restart, and a reset brings back the sample data', async ({ page, server }) => {
  server.seed()
  await page.goto('/organizations')
  await expect(page.getByRole('rowheader').first()).toBeVisible()
  const sample = await names(page)
  await page.getByRole('button', { name: 'Add organization' }).click()
  await panel(page).getByLabel('Name').fill('Zebra Works')
  await save(page, 'Add organization', 'Organization added')
  await server.restartBackend()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Zebra Works' })).toBeVisible()
  expect((await names(page)).toSorted()).toEqual([...sample, 'Zebra Works'].toSorted())
  server.seed()
  await page.reload()
  await expect(page.getByRole('rowheader')).toHaveCount(sample.length)
  expect(await names(page)).toEqual(sample)
})

test('an empty start stays empty, and every screen leads to a first record', async ({ page, server }) => {
  server.seed('empty')
  await server.restartBackend()
  for (const kind of ['organizations', 'contacts', 'deals']) expect(await server.api('GET', `/${kind}`)).toEqual([])

  for (const [path, button] of [
    ['/', 'Add organization'],
    ['/organizations', 'Add organization'],
    ['/contacts', 'Add contact'],
    ['/deals', 'Add deal'],
    ['/pipeline', 'Add deal'],
  ] as const) {
    await page.goto(path)
    await page.locator('main .panel').getByRole('button', { name: button }).click()
    await expect(panel(page).getByLabel('Name', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
  }

  // The first record, from the last of those screens.
  await page.locator('main .panel').getByRole('button', { name: 'Add deal' }).click()
  await panel(page).getByLabel('Name').fill('First deal')
  await save(page, 'Add deal', 'Deal added')
  await expect(
    page.getByRole('region', { name: 'New', exact: true }).getByRole('link', { name: 'First deal' }),
  ).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByText('1 open deal', { exact: true })).toBeVisible()
})
