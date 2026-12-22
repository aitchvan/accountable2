import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import type { RecordLink } from '../frontend/src/api/types'
import { expect, test } from './fixtures'
import { MODES, expectMessage, openIn, panel } from './helpers'

async function check(page: Page) {
  // Colors are measured wrongly while something is still fading in.
  await page.waitForFunction(() => document.getAnimations().every((each) => each.playState !== 'running'))
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(
    violations.map(
      ({ id, nodes }) =>
        `${id}: ${nodes
          .map((node) => node.html)
          .slice(0, 3)
          .join(' | ')}`,
    ),
  ).toEqual([])
}

const SCREENS = {
  '/': 'Recent activity',
  '/organizations': 'Halden Freight',
  '/contacts': 'Priya Nandan',
  '/deals': 'Ward scheduling',
  '/pipeline': 'Ward scheduling',
  '/nowhere': 'Not found',
}

for (const mode of MODES) {
  for (const [path, text] of Object.entries(SCREENS)) {
    test(`${path} passes the automatic checks in ${mode} mode`, async ({ page, server }) => {
      server.seed()
      await openIn(page, mode)
      await page.goto(path)
      await expect(page.getByText(text).first()).toBeVisible()
      await check(page)
    })
  }

  test(`record pages, forms and dialogs pass the automatic checks in ${mode} mode`, async ({ page, server }) => {
    server.seed()
    await openIn(page, mode)
    for (const [kind, name] of [
      ['organizations', 'Halden Freight'],
      ['contacts', 'Priya Nandan'],
      ['deals', 'Ward scheduling'],
    ]) {
      const record = (await server.api<RecordLink[]>('GET', `/${kind}`)).find((each) => each.name === name)!
      await page.goto(`/${kind}/${record.id}`)
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      await page.waitForLoadState('networkidle')
      await check(page)
      await page.getByRole('button', { name: 'Edit', exact: true }).first().click()
      await panel(page).getByLabel('Name', { exact: true }).fill('')
      await panel(page).getByRole('button', { name: 'Save' }).click()
      await check(page)
      await panel(page).getByLabel('Name', { exact: true }).fill(name!)
      await page.keyboard.press('Escape')
      await expect(panel(page)).toBeHidden()
      await page.getByRole('button', { name: 'Delete', exact: true }).first().click()
      await expect(page.getByRole('alertdialog')).toBeVisible()
      await page.waitForLoadState('networkidle')
      await check(page)
      await page.keyboard.press('Escape')
    }
  })

  test(`empty screens pass the automatic checks in ${mode} mode`, async ({ page, server }) => {
    server.seed('empty')
    await openIn(page, mode)
    for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline']) {
      await page.goto(path)
      await page.locator('main .panel').getByRole('button').first().waitFor()
      await check(page)
    }
  })
}

for (const mode of MODES) {
  test.describe(`new screens in ${mode} mode`, () => {
    test.describe('signed out', () => {
      test.use({ signedIn: false })

      test('the sign-in screen passes the automatic checks', async ({ page }) => {
        await openIn(page, mode)
        await page.goto('/')
        await expect(page.getByLabel('Password')).toBeVisible()
        await check(page)
      })
    })

    test('the account menu passes the automatic checks', async ({ page, server }) => {
      server.seed()
      await openIn(page, mode)
      await page.goto('/')
      await page.getByRole('button', { name: /Account menu for/ }).click()
      await expect(page.getByRole('menu')).toBeVisible()
      await check(page)
    })

    test('search results pass the automatic checks', async ({ page, server }) => {
      server.seed()
      await openIn(page, mode)
      await page.goto('/')
      await page.getByRole('searchbox', { name: 'Search' }).fill('halden')
      await expect(page.getByRole('region', { name: 'Search results' })).toBeVisible()
      await check(page)
    })
  })
}

test('a deal can be added with only the keyboard', async ({ page, server }) => {
  server.seed()
  await page.goto('/pipeline')
  await expect(page.getByRole('link', { name: 'Ward scheduling' })).toBeVisible()
  const { keyboard } = page

  /** Tabs until the focus is on something with this name. */
  async function tabTo(name: string) {
    for (let press = 0; press < 40; press++) {
      await keyboard.press('Tab')
      const focused = page.locator(':focus')
      const found = await focused
        .evaluate(
          (element: HTMLElement & { labels?: NodeListOf<HTMLLabelElement> }) =>
            element.getAttribute('aria-label') ?? element.labels?.[0]?.textContent ?? element.textContent,
          null,
          { timeout: 500 },
        )
        .catch(() => '')
      if (found?.trim() === name) {
        // Whatever has the focus must show it.
        expect(
          await focused.evaluate((element) => {
            const { outlineStyle, boxShadow } = getComputedStyle(element)
            return outlineStyle !== 'none' || boxShadow !== 'none'
          }),
          `${name} shows its focus`,
        ).toBe(true)
        return
      }
    }
    throw new Error(`Tab never reached ${name}`)
  }

  await tabTo('Add deal')
  await keyboard.press('Enter')
  await expect(panel(page).getByLabel('Name', { exact: true })).toBeFocused()
  await keyboard.type('Keyboard deal')
  await tabTo('Value in US dollars')
  await keyboard.type('12500')
  await tabTo('Stage')
  await keyboard.press('Enter')
  await expect(page.getByRole('listbox')).toBeVisible()
  await keyboard.press('ArrowDown')
  await keyboard.press('Enter')
  await tabTo('Organization')
  await keyboard.press('Enter')
  await keyboard.type('Halden')
  await keyboard.press('Enter')
  await tabTo('Add deal')
  await keyboard.press('Enter')
  await expectMessage(page, 'Deal added')
  await expect(page.getByRole('region', { name: 'Qualified', exact: true }).getByRole('listitem').first()).toHaveText(
    /\$12,500.*25%.*Keyboard deal.*Halden Freight/,
  )
})
