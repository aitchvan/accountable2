import { Command } from 'cmdk'
import { Check, ChevronDown } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useMemo, useState } from 'react'
import { inputLook, type ControlProps } from './Field'

export type Choice = { id: number; name: string; detail?: string | null }

type PickerProps = ControlProps & {
  value: number | null
  choices: Choice[]
  onChange: (id: number | null) => void
  /** What a blank choice is called, such as "No organization". */
  none: string
  /** What's being searched, such as "organizations". */
  what: string
}

const SHOWN = 50

/** Chooses a record from a list that can be searched. */
export function Picker({ value, choices, onChange, none, what, ...control }: PickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const matches = useMemo(() => {
    const text = search.trim().toLowerCase()
    return text ? choices.filter(({ name, detail }) => `${name} ${detail ?? ''}`.toLowerCase().includes(text)) : choices
  }, [choices, search])
  const chosen = choices.find((choice) => choice.id === value)

  function choose(id: number | null) {
    onChange(id)
    setOpen(false)
  }

  const item = (id: number | null, name: string, detail?: string | null) => (
    <Command.Item
      key={id ?? 'none'}
      value={String(id)}
      onSelect={() => choose(id)}
      className="rounded-label data-[selected=true]:bg-page flex cursor-pointer items-center gap-3 px-2.5 py-1.5"
    >
      <span className="min-w-0 flex-1">
        <span className={`block truncate ${id === null ? 'text-ink-soft' : ''}`}>{name}</span>
        {detail && <span className="text-small text-ink-soft block truncate">{detail}</span>}
      </span>
      {id === value && <Check size={15} aria-hidden />}
    </Command.Item>
  )

  return (
    <Popover.Root
      modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setSearch('')
      }}
    >
      <Popover.Trigger
        type="button"
        className={`${inputLook} flex items-center justify-between gap-2 text-left`}
        {...control}
      >
        <span className={`truncate ${chosen ? '' : 'text-ink-soft'}`}>{chosen?.name ?? none}</span>
        <ChevronDown size={16} className="text-ink-soft flex-none" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          aria-label={`Choose from ${what}`}
          className="bg-surface rounded-control shadow-raised animate-fade-in z-40 w-(--radix-popover-trigger-width) p-1"
        >
          <Command shouldFilter={false} label={`Search ${what}`}>
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder={`Search ${what}`}
              className={`${inputLook} mb-1`}
            />
            <Command.List className="max-h-64 overflow-y-auto">
              {!search.trim() && item(null, none)}
              {matches.slice(0, SHOWN).map(({ id, name, detail }) => item(id, name, detail))}
              {matches.length > SHOWN && (
                <p className="text-small text-ink-soft px-2.5 py-2">
                  {matches.length - SHOWN} more. Type to narrow the list.
                </p>
              )}
              {matches.length === 0 && (
                <Command.Empty className="text-ink-soft px-2.5 py-2">No {what} match</Command.Empty>
              )}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
