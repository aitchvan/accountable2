/** The theme the app is drawn in: light or dark. */
export type Mode = 'light' | 'dark'

/** What the user picked. System follows the device's setting. */
export type ModeChoice = 'system' | Mode

/** Also in index.html, which sets the mode before the app loads. */
export const STORAGE_KEY = 'accountable-mode'

const DARK_QUERY = '(prefers-color-scheme: dark)'

export const CHOICES: { value: ModeChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

/** The choice remembered in this browser. Nothing remembered means Light, whatever the device says (G9). */
export function storedChoice(): ModeChoice {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'system' || stored === 'dark' || stored === 'light' ? stored : 'light'
}

export const systemMode = (): Mode => (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light')

export const resolve = (choice: ModeChoice): Mode => (choice === 'system' ? systemMode() : choice)

export const currentMode = (): Mode => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light')

/** Draws the app in the chosen mode, and remembers the choice in this browser. */
export function changeMode(choice: ModeChoice) {
  document.documentElement.dataset.mode = resolve(choice)
  localStorage.setItem(STORAGE_KEY, choice)
}

/** While the choice is System, redraws when the device's setting changes. Returns a function that stops watching. */
export function followSystem(): () => void {
  const query = window.matchMedia(DARK_QUERY)
  const update = () => {
    if (storedChoice() === 'system') document.documentElement.dataset.mode = systemMode()
  }
  query.addEventListener('change', update)
  return () => query.removeEventListener('change', update)
}
