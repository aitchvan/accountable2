import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openIn } from './helpers'

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'

const expectBackground = (page: Page, color: string) =>
  expect(page.locator('body')).toHaveCSS('background-color', color)

const openAccountMenu = async (page: Page) => {
  await page.getByRole('button', { name: /Account menu for/ }).click()
  return page.getByRole('menu')
}

test('System follows the computer, and changes when the computer changes (T1)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expectBackground(page, LIGHT_PAGE)
  const menu = await openAccountMenu(page)
  await menu.getByRole('menuitemradio', { name: 'System' }).click()
  await expectBackground(page, DARK_PAGE)
  await page.emulateMedia({ colorScheme: 'light' })
  await expectBackground(page, LIGHT_PAGE)
})

test('a light or dark choice is kept after a reload, whatever the computer says (T2)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await expectBackground(page, LIGHT_PAGE)

  let menu = await openAccountMenu(page)
  await menu.getByRole('menuitemradio', { name: 'Dark' }).click()
  await expectBackground(page, DARK_PAGE)

  await page.reload()
  await expectBackground(page, DARK_PAGE)

  menu = await openAccountMenu(page)
  await menu.getByRole('menuitemradio', { name: 'Light' }).click()
  await expectBackground(page, LIGHT_PAGE)
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await expectBackground(page, LIGHT_PAGE)

  menu = await openAccountMenu(page)
  await menu.getByRole('menuitemradio', { name: 'System' }).click()
  await expectBackground(page, DARK_PAGE)
})

test('the theme choice is in the account menu on every page, and the sidebar has no toggle (T3)', async ({
  page,
  server,
}) => {
  server.seed()
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/nowhere']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: /Account menu for/ })).toBeInViewport({ ratio: 1 })
  }
  await expect(page.getByRole('button', { name: /mode$/ })).toHaveCount(0)
})

test('a page opens in dark mode before the app has loaded (T4)', async ({ page }) => {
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

test('a page opens in light before the app has loaded when nothing is chosen, whatever the computer says (T5)', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/*.js', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expectBackground(page, LIGHT_PAGE)
  release()
})

test('signing out from the menu returns to the sign-in screen (U3)', async ({ page }) => {
  await page.goto('/')
  const menu = await openAccountMenu(page)
  await menu.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByLabel('Password')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Accountable' })).toBeVisible()
})
