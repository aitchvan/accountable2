import type { Page } from '@playwright/test'
import { expect } from './fixtures'

export const MODES = ['light', 'dark'] as const

/** Every page opened from now on is in this mode, as if it had been chosen before. */
export const openIn = (page: Page, mode: (typeof MODES)[number]) =>
  page.addInitScript((chosen) => localStorage.setItem('accountable-mode', chosen), mode)

export const panel = (page: Page) => page.getByRole('dialog')
export const row = (page: Page, name: string) => page.getByRole('row').filter({ hasText: name })

/** The names in a table, from the top. */
export const names = (page: Page) => page.getByRole('rowheader').allInnerTexts()

export async function pick(page: Page, label: string, name: string) {
  await panel(page).getByLabel(label, { exact: true }).click()
  await page
    .getByPlaceholder(/^Search/)
    .last()
    .fill(name)
  await page.getByRole('option', { name }).click()
}

export async function select(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

/** Radix repeats each message off screen for screen readers, so look only at the visible ones. */
export const expectMessage = (page: Page, text: string | RegExp) =>
  expect(page.getByRole('region', { name: /^Notifications/ }).getByText(text)).toBeVisible()

/** Saves the open panel and waits for the message that confirms it. */
export async function save(page: Page, button: string, message: string) {
  await panel(page).getByRole('button', { name: button, exact: true }).click()
  await expectMessage(page, message)
  await expect(panel(page)).toBeHidden()
}
