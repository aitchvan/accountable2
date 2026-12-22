import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { AuthContext } from '../features/auth/AuthContext'
import type { Session } from '../features/auth/session'
import { STORAGE_KEY } from '../lib/mode'
import { UserMenu, initialsOf } from './UserMenu'

const root = document.documentElement

beforeEach(() => {
  delete root.dataset.mode
  localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})

function menuFor(session: Session, signOut = vi.fn(async () => {})) {
  render(
    <AuthContext.Provider value={{ session, signOut }}>
      <UserMenu />
    </AuthContext.Provider>,
  )
  return { signOut }
}

const ana: Session = { token: 't', email: 'ana.lee@example.com', displayName: 'Ana Lee' }

async function open() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: /Account menu/ }))
  return user
}

it('shows the initials of the name, and who is signed in', async () => {
  menuFor(ana)
  expect(screen.getByRole('button', { name: 'Account menu for Ana Lee' })).toHaveTextContent('AL')
  await open()
  expect(await screen.findByText('ana.lee@example.com')).toBeInTheDocument()
})

it('uses the email when there is no name', () => {
  menuFor({ ...ana, displayName: null })
  expect(screen.getByRole('button', { name: 'Account menu for ana.lee@example.com' })).toHaveTextContent(/^A(?!L)/)
})

it('takes one letter from each of the first and last words, or one from the email (U13)', () => {
  expect(initialsOf('Ana Maria Smith-Jones', 'p@example.com')).toBe('AS')
  expect(initialsOf('Priya', 'p@example.com')).toBe('P')
  expect(initialsOf(null, 'ana.lee@example.com')).toBe('A')
  expect(initialsOf('  ', 'x@example.com')).toBe('X')
})

it('offers System, Light and Dark, with Light chosen when nothing is remembered', async () => {
  menuFor(ana)
  await open()
  const menu = await screen.findByRole('menu')
  expect(within(menu).getByRole('menuitemradio', { name: 'System' })).not.toBeChecked()
  expect(within(menu).getByRole('menuitemradio', { name: 'Light' })).toBeChecked()
  expect(within(menu).getByRole('menuitemradio', { name: 'Dark' })).not.toBeChecked()
})

it('switches the theme and remembers a light or dark choice (U2)', async () => {
  menuFor(ana)
  const user = await open()
  await user.click(await screen.findByRole('menuitemradio', { name: 'Dark' }))
  expect(root).toHaveAttribute('data-mode', 'dark')
  expect(localStorage.getItem(STORAGE_KEY)).toBe('dark')

  await user.click(screen.getByRole('button', { name: /Account menu/ }))
  await user.click(await screen.findByRole('menuitemradio', { name: 'System' }))
  expect(localStorage.getItem(STORAGE_KEY)).toBe('system')
})

it('signs out from the menu (U3)', async () => {
  const { signOut } = menuFor(ana)
  const user = await open()
  await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }))
  expect(signOut).toHaveBeenCalledTimes(1)
})
