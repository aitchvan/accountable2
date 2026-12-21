import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openIn } from './helpers'

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'

const expectBackground = (page: Page, color: string) =>
  expect(page.locator('body')).toHaveCSS('background-color', color)

test('the toggle switches the app to dark mode, and a reload keeps it', async ({ page }) => {
  await page.goto('/')
  await expectBackground(page, LIGHT_PAGE)
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await expectBackground(page, DARK_PAGE)

  await page.reload()
  await expectBackground(page, DARK_PAGE)
  await page.getByRole('button', { name: 'Light mode' }).click()
  await expectBackground(page, LIGHT_PAGE)

  await page.reload()
  await expect(page.getByRole('button', { name: 'Dark mode' })).toBeVisible()
  await expectBackground(page, LIGHT_PAGE)
})

test('the toggle is in view on every page', async ({ page, server }) => {
  server.seed()
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/nowhere']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect(page.getByRole('button', { name: 'Dark mode' })).toBeInViewport({ ratio: 1 })
  }
})

test("the computer's own dark mode setting is ignored", async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Dark mode' })).toBeVisible()
  await expectBackground(page, LIGHT_PAGE)
})

test('a page opens in dark mode before the app has loaded', async ({ page }) => {
  await openIn(page, 'dark')
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/*.js', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expectBackground(page, DARK_PAGE)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
  release()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectBackground(page, DARK_PAGE)
})
