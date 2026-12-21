import { X } from 'lucide-react'
import { Toast } from 'radix-ui'
import { useSyncExternalStore } from 'react'

type Action = { label: string; run: () => void }
type Message = { id: number; text: string; isError: boolean; action?: Action }

let messages: Message[] = []
let nextId = 1
const listeners = new Set<() => void>()

function update(next: Message[]) {
  messages = next
  for (const listener of listeners) listener()
}

function show(text: string, isError: boolean, action?: Action) {
  // A confirmation gives way to whatever comes next. Problems stay, but each is only shown once.
  const kept = messages.filter((message) => message.isError && message.text !== text)
  update([...kept, { id: nextId++, text, isError, action }].slice(-4))
}

/** Confirms something for a few seconds, and can offer to undo it. */
export const say = (text: string, action?: Action) => show(text, false, action)
/** Reports a problem, and stays until it's dismissed. */
export const sayError = (text: string) => show(text, true)
export const clearMessages = () => update([])

const dismiss = (id: number) => update(messages.filter((message) => message.id !== id))

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function Messages() {
  const current = useSyncExternalStore(subscribe, () => messages)
  return (
    <Toast.Provider swipeDirection="right">
      {current.map(({ id, text, isError, action }) => (
        <Toast.Root
          key={id}
          type={isError ? 'foreground' : 'background'}
          duration={isError ? Infinity : action ? 8000 : 4000}
          onOpenChange={(open) => !open && dismiss(id)}
          className={`rounded-control shadow-raised animate-slide-in pointer-events-auto flex items-start gap-3 py-2.5 pr-2 pl-4 ${
            isError ? 'bg-alert-dark text-ink-inverse' : 'bg-ink text-ink-inverse'
          }`}
        >
          <Toast.Description className="flex-1 py-0.5">{text}</Toast.Description>
          {action && (
            <Toast.Action
              altText={action.label}
              onClick={action.run}
              className="rounded px-1.5 py-0.5 font-semibold underline underline-offset-2 hover:bg-surface/15 focus-visible:outline-current"
            >
              {action.label}
            </Toast.Action>
          )}
          <Toast.Close aria-label="Dismiss" className="rounded p-1 hover:bg-surface/15 focus-visible:outline-current">
            <X size={16} aria-hidden />
          </Toast.Close>
        </Toast.Root>
      ))}
      {/* In the middle, so that it never covers the buttons of a side panel. */}
      <Toast.Viewport className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 grid w-90 gap-2 outline-none" />
    </Toast.Provider>
  )
}
