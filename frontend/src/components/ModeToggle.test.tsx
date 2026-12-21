import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { ModeToggle } from './ModeToggle'

const root = document.documentElement

beforeEach(() => {
  delete root.dataset.mode
  localStorage.clear()
})

it('switches to dark mode and back, and remembers each choice', async () => {
  const user = userEvent.setup()
  render(<ModeToggle />)
  await user.click(screen.getByRole('button', { name: 'Dark mode' }))
  expect(root).toHaveAttribute('data-mode', 'dark')
  expect(Object.values({ ...localStorage })).toEqual(['dark'])
  await user.click(screen.getByRole('button', { name: 'Light mode' }))
  expect(root).toHaveAttribute('data-mode', 'light')
  expect(Object.values({ ...localStorage })).toEqual(['light'])
})

it('offers light mode when the page opened in dark mode', () => {
  root.dataset.mode = 'dark'
  render(<ModeToggle />)
  expect(screen.getByRole('button', { name: 'Light mode' })).toBeInTheDocument()
})
