import { expect, test } from './fixtures'
import { TEST_EMAIL, TEST_PASSWORD } from './testAccount'

test.describe('signed out', () => {
  test.use({ signedIn: false })

  test('every address shows the sign-in screen, including unknown and record addresses', async ({ page }) => {
    for (const address of ['/', '/organizations', '/deals/3', '/no-such-page']) {
      await page.goto(address)
      await expect(page.getByLabel('Password')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Accountable' })).toBeVisible()
    }
  })

  test('there is no sign-up', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/sign up|create an account/i)).toHaveCount(0)
  })

  test('signing in opens the address that was asked for', async ({ page }) => {
    await page.goto('/contacts')
    await page.getByLabel('Email').fill(TEST_EMAIL)
    await page.getByLabel('Password').fill(TEST_PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByLabel('Password')).toHaveCount(0)
    await expect(page).toHaveURL(/\/contacts$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
  })

  test('a wrong password shows the message and keeps the email', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Email').fill(TEST_EMAIL)
    await page.getByLabel('Password').fill('not the password')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText("That email or password isn't right. Check them and try again.")
    await expect(page.getByLabel('Email')).toHaveValue(TEST_EMAIL)
  })
})

test.describe('the session ends during a form', () => {
  // The browser reports the refused request as an error, which the test causes on purpose.
  test.use({ allowedErrors: [/status of 401/] })

  test('the next save fails with the message, and the typed text stays', async ({ page }) => {
    await page.goto('/organizations')
    await page.getByRole('button', { name: 'Add organization' }).click()
    await page.getByLabel('Name', { exact: true }).fill('Kept while signed out')
    // The API refuses the next save, as it would once the session has run out.
    await page.route(
      '**/api/organizations',
      (route) => route.fulfill({ status: 401, json: { message: 'Sign in to continue.' } }),
      { times: 1 },
    )
    await page.getByRole('button', { name: 'Add organization', exact: true }).click()
    await expect(page.getByText(/Your session has ended/)).toBeVisible()
    // Radix hides the form under the sign-in dialog from the accessibility tree, so the message is found by its text.
    await expect(page.getByText("Couldn't save the organization. Sign in to continue.", { exact: true })).toBeAttached()
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Kept while signed out')

    // Signing in again keeps the same page, and the typed text is still there.
    await page.getByLabel('Email').fill(TEST_EMAIL)
    await page.getByLabel('Password').fill(TEST_PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText(/Your session has ended/)).toHaveCount(0)
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Kept while signed out')
  })
})
