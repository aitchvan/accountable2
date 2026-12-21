import { X } from 'lucide-react'
import { AlertDialog, Dialog } from 'radix-ui'
import { useState, type FormEvent, type ReactNode } from 'react'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { ApiError } from '../api/client'
import { Button } from './Button'
import { unfinishedDate } from './Field'

/** Puts the server's messages beside their fields. Any other problem goes at the top of the form. */
export function showErrors<T extends FieldValues>(form: UseFormReturn<T>, error: unknown, what: string) {
  const fields = error instanceof ApiError ? Object.entries(error.fields) : []
  const known = fields.filter(([name]) => name in form.getValues())
  for (const [name, message] of known) form.setError(name as Path<T>, { message })
  if (known.length === 0) {
    form.setError('root', {
      message: `Couldn't save the ${what}. ${error instanceof Error ? error.message : ''}`.trim(),
    })
  }
}

export const FormError = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="bg-alert-tint text-alert-dark rounded-control px-3 py-2 font-medium">
      {message}
    </p>
  ) : null

/** Submits a form, first catching a date that's only partly typed. */
export function submitForm<T extends FieldValues>(
  event: FormEvent<HTMLFormElement>,
  form: UseFormReturn<T>,
  save: (values: T) => Promise<void>,
) {
  const unfinished = unfinishedDate(event.currentTarget)
  if (unfinished) {
    event.preventDefault()
    form.setError(unfinished.name as Path<T>, { message: 'Enter the whole date, or clear it.' }, { shouldFocus: true })
    return
  }
  void form.handleSubmit(save)(event)
}

type SidePanelFormProps<T extends FieldValues> = {
  title: string
  submitLabel: string
  form: UseFormReturn<T>
  onSave: (values: T) => Promise<void>
  onClose: () => void
  children: ReactNode
}

/** A form that slides in from the right, and asks before throwing away changes. */
export function SidePanelForm<T extends FieldValues>({
  title,
  submitLabel,
  form,
  onSave,
  onClose,
  children,
}: SidePanelFormProps<T>) {
  const [asking, setAsking] = useState(false)
  const { isDirty, isSubmitting, errors } = form.formState
  const close = () => (isDirty ? setAsking(true) : onClose())

  return (
    <Dialog.Root open onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-ink/35 animate-fade-in fixed inset-0 z-30" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Start in the first field to type in, not on the Close button.
            event.preventDefault()
            const panel = event.currentTarget as HTMLElement
            panel.querySelector<HTMLElement>('input:not([type=radio]), textarea')?.focus()
          }}
          className="bg-surface shadow-raised animate-slide-in fixed inset-y-0 right-0 z-30 flex w-110 flex-col outline-none"
        >
          <header className="flex items-center justify-between px-6 pt-5 pb-3">
            <Dialog.Title className="text-[20px]">{title}</Dialog.Title>
            <Button look="icon" onClick={close} aria-label="Close">
              <X size={18} aria-hidden />
            </Button>
          </header>
          <form
            noValidate
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => submitForm(event, form, onSave)}
          >
            <div className="grid flex-1 content-start gap-4 overflow-y-auto px-6 py-2">
              <FormError message={errors.root?.message} />
              {children}
            </div>
            <footer className="flex justify-end gap-2 px-6 py-4">
              <Button look="plain" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {submitLabel}
              </Button>
            </footer>
          </form>
          <Confirm
            open={asking}
            title="Discard your changes?"
            cancel="Keep editing"
            action="Discard"
            onCancel={() => setAsking(false)}
            onConfirm={onClose}
          >
            What you typed hasn't been saved.
          </Confirm>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type ConfirmProps = {
  open: boolean
  title: string
  cancel?: string
  action: string
  busy?: boolean
  onCancel: () => void
  onConfirm: () => void
  children: ReactNode
}

/** Asks before something that can't be undone. */
export function Confirm({ open, title, cancel = 'Cancel', action, busy, onCancel, onConfirm, children }: ConfirmProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="bg-ink/35 animate-fade-in fixed inset-0 z-40" />
        <AlertDialog.Content className="panel shadow-raised animate-fade-in fixed top-1/2 left-1/2 z-40 w-105 -translate-1/2 p-5">
          <AlertDialog.Title className="break-words">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="text-ink-soft mt-2 mb-5">{children}</div>
          </AlertDialog.Description>
          <div className="flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button look="plain">{cancel}</Button>
            </AlertDialog.Cancel>
            <Button look="danger" disabled={busy} onClick={onConfirm}>
              {action}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
