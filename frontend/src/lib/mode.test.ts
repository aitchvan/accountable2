import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { changeMode, currentMode, followSystem, storedChoice, STORAGE_KEY } from './mode'

const root = document.documentElement

/** Pretends the device is set to dark (or light), and lets a test change it. */
function device(dark: boolean) {
  const listeners = new Set<() => void>()
  let matches = dark
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return matches
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }))
  return {
    change(next: boolean) {
      matches = next
      listeners.forEach((listener) => listener())
    },
  }
}

beforeEach(() => {
  delete root.dataset.mode
  localStorage.clear()
})

afterEach(() => vi.unstubAllGlobals())

it('starts in light when nothing has been chosen, whatever the device says', () => {
  device(true)
  expect(storedChoice()).toBe('light')
})

it('follows the device when System is chosen, and draws light on a light device', () => {
  device(false)
  changeMode('system')
  expect(storedChoice()).toBe('system')
  expect(currentMode()).toBe('light')
})

it('follows a dark device when System is chosen', () => {
  device(true)
  changeMode('system')
  expect(root).toHaveAttribute('data-mode', 'dark')
})

it('remembers a chosen light or dark, whatever the device says', () => {
  device(true)
  changeMode('light')
  expect(root).toHaveAttribute('data-mode', 'light')
  expect(localStorage.getItem(STORAGE_KEY)).toBe('light')
  expect(storedChoice()).toBe('light')
  changeMode('dark')
  expect(root).toHaveAttribute('data-mode', 'dark')
  expect(storedChoice()).toBe('dark')
})

it('remembers System as a choice of its own', () => {
  device(false)
  changeMode('dark')
  changeMode('system')
  expect(localStorage.getItem(STORAGE_KEY)).toBe('system')
  expect(storedChoice()).toBe('system')
  expect(root).toHaveAttribute('data-mode', 'light')
})

it('redraws when the device changes while the choice is System', () => {
  const to = device(false)
  changeMode('system')
  const stop = followSystem()
  to.change(true)
  expect(root).toHaveAttribute('data-mode', 'dark')
  stop()
  to.change(false)
  expect(root).toHaveAttribute('data-mode', 'dark')
})

it('does not redraw for the device when a light or dark choice is set', () => {
  const to = device(false)
  changeMode('light')
  const stop = followSystem()
  to.change(true)
  expect(root).toHaveAttribute('data-mode', 'light')
  stop()
})
