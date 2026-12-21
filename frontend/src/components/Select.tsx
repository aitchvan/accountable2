import { Check, ChevronDown } from 'lucide-react'
import { Select as Radix } from 'radix-ui'
import { inputLook, type ControlProps } from './Field'

type SelectProps<T extends string> = Partial<ControlProps> & {
  value: T
  options: readonly T[]
  onChange: (value: T) => void
  disabled?: boolean
  'aria-label'?: string
}

export function Select<T extends string>({ value, options, onChange, disabled, ...control }: SelectProps<T>) {
  return (
    <Radix.Root value={value} onValueChange={(next) => onChange(next as T)} disabled={disabled}>
      <Radix.Trigger className={`${inputLook} flex items-center justify-between gap-2 text-left`} {...control}>
        <Radix.Value />
        <ChevronDown size={16} className="text-ink-soft" aria-hidden />
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content
          position="popper"
          sideOffset={4}
          className="bg-surface rounded-control shadow-raised animate-fade-in z-40 min-w-(--radix-select-trigger-width) p-1"
        >
          <Radix.Viewport>
            {options.map((option) => (
              <Radix.Item
                key={option}
                value={option}
                className="rounded-label data-highlighted:bg-page flex cursor-pointer items-center justify-between gap-4 px-2.5 py-1.5 outline-none"
              >
                <Radix.ItemText>{option}</Radix.ItemText>
                <Radix.ItemIndicator>
                  <Check size={15} aria-hidden />
                </Radix.ItemIndicator>
              </Radix.Item>
            ))}
          </Radix.Viewport>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  )
}
