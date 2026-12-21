import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { changeMode, currentMode } from '../lib/mode'

/** Switches between light mode and dark mode. It's named after the mode it switches to. */
export function ModeToggle() {
  const [mode, setMode] = useState(currentMode)
  const other = mode === 'dark' ? 'light' : 'dark'
  const Icon = other === 'dark' ? Moon : Sun

  function toggle() {
    setMode(other)
    changeMode(other)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded-control text-ink-soft hover:bg-page mt-auto flex items-center gap-[11px] px-3 py-2.5 font-medium"
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden />
      {other === 'dark' ? 'Dark mode' : 'Light mode'}
    </button>
  )
}
