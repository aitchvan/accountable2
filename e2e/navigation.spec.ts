import { expect, test } from './fixtures'

const SECTIONS = ['Organizations', 'Contacts', 'Deals', 'Pipeline']

test('opens on the dashboard and reaches every section', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  for (const section of SECTIONS) {
    await page.getByRole('navigation').getByRole('link', { name: section }).click()
    await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible()
    await expect(page).toHaveTitle(`${section} - Accountable`)
  }
})

test('the top bar goes across the page above the sidebar, and both stay in view', async ({ page, server }) => {
  server.seed()
  await page.goto('/contacts')
  await expect(page.getByRole('rowheader')).toHaveCount(60)
  const bar = page.getByRole('banner')
  const sidebar = page.getByRole('navigation', { name: 'Sections' })
  for (const scrolled of [0, 1000]) {
    await page.evaluate((top) => window.scrollTo(0, top), scrolled)
    const { width } = await page.evaluate(() => ({ width: document.documentElement.clientWidth }))
    const box = (await bar.boundingBox())!
    expect(box).toMatchObject({ x: 0, y: 0, width })
    expect((await sidebar.boundingBox())!.y).toBeGreaterThanOrEqual(box.height)
    await expect(sidebar.getByRole('link', { name: 'Pipeline' })).toBeInViewport({ ratio: 1 })
  }
  // The table's headings stop just below the bar, not behind it.
  const headings = (await page.getByRole('columnheader').first().boundingBox())!
  expect(headings.y).toBeCloseTo((await bar.boundingBox())!.height, 0)
})

test('back and refresh work', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Contacts' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  await expect(page).toHaveURL('/deals')
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
})

test('an unknown address says so and leads back', async ({ page }) => {
  await page.goto('/nowhere')
  await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to the dashboard' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
})

test('fonts come with the app', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const loaded = await page.evaluate(() =>
    [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family),
  )
  expect(loaded.join()).toContain('Instrument Sans Variable')
})
