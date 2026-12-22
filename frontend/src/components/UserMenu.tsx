import { DropdownMenu } from 'radix-ui'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../features/auth/AuthContext'
import { CHOICES, storedChoice, changeMode, type ModeChoice } from '../lib/mode'

/** The first letters of the name's first and last words, or of the email when there is no name (U13). */
export function initialsOf(displayName: string | null, email: string): string {
  const words = (displayName ?? '').split(/\s+/).filter(Boolean)
  const shown = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0] ?? email]
  return shown.map((word) => word?.charAt(0).toUpperCase()).join('')
}

/** Who is signed in, the theme choice, and sign out (U1 to U4). */
export function UserMenu() {
  const { session, signOut } = useAuth()
  const [choice, setChoice] = useState<ModeChoice>(storedChoice)
  const name = session.displayName ?? session.email

  function pick(next: ModeChoice) {
    setChoice(next)
    changeMode(next)
  }

  return (
    // Not modal, and not portaled: the menu stays inside the top bar, so it's in the banner landmark, and the rest of the page stays reachable.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="bg-primary-tint text-ink rounded-full flex h-9 w-9 items-center justify-center font-semibold">
        <span aria-hidden>{initialsOf(session.displayName, session.email)}</span>
        <span className="sr-only">{`Account menu for ${name}`}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" sideOffset={8} className="bg-surface shadow-raised rounded-panel z-50 w-64 p-2">
        <div className="px-3 py-2">
          <p className="font-semibold">{name}</p>
          {session.displayName && <p className="text-small text-ink-soft truncate">{session.email}</p>}
        </div>
        <DropdownMenu.Separator className="bg-outline my-1 h-px" />
        <DropdownMenu.Label className="text-small text-ink-soft px-3 pt-2 pb-1">Theme</DropdownMenu.Label>
        <DropdownMenu.RadioGroup value={choice} onValueChange={(value) => pick(value as ModeChoice)}>
          {CHOICES.map(({ value, label }) => (
            <DropdownMenu.RadioItem
              key={value}
              value={value}
              className="rounded-control hover:bg-page flex cursor-pointer items-center justify-between px-3 py-2 outline-none data-[highlighted]:bg-page"
            >
              {label}
              <DropdownMenu.ItemIndicator>
                <Check size={16} aria-hidden />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
        <DropdownMenu.Separator className="bg-outline my-1 h-px" />
        <DropdownMenu.Item
          onSelect={() => void signOut()}
          className="rounded-control hover:bg-page cursor-pointer px-3 py-2 outline-none data-[highlighted]:bg-page"
        >
          Sign out
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  )
}
