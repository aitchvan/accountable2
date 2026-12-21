export type Mode = 'light' | 'dark'

/** Also in index.html, which sets the mode before the app loads. */
const STORAGE_KEY = 'accountable-mode'

export const currentMode = (): Mode => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light')

/** Switches the whole app, and remembers the choice in this browser. */
export function changeMode(mode: Mode) {
  document.documentElement.dataset.mode = mode
  localStorage.setItem(STORAGE_KEY, mode)
}
