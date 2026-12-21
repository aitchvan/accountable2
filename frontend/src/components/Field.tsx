import { useId, type ComponentProps, type ReactNode } from 'react'

export const inputLook =
  'border-outline rounded-control bg-surface w-full border px-3 py-2 placeholder:text-ink-soft aria-invalid:border-alert-dark disabled:bg-page disabled:text-ink-soft'

export type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }

type FieldProps = {
  label: string
  error?: string
  hint?: string
  children: (props: ControlProps) => ReactNode
}

/** A label, its control, and a hint or error that's tied to the control for screen readers. */
export function Field({ label, error, hint, children }: FieldProps) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={`text-small mt-1 ${error ? 'text-alert-dark font-medium' : 'text-ink-soft'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

type InputFieldProps = Omit<ComponentProps<'input'>, 'children'> & Omit<FieldProps, 'children'>

export const InputField = ({ label, error, hint, className = '', ...props }: InputFieldProps) => (
  <Field label={label} error={error} hint={hint}>
    {(control) => <input autoComplete="off" className={`${inputLook} ${className}`} {...control} {...props} />}
  </Field>
)

type TextFieldProps = Omit<ComponentProps<'textarea'>, 'children'> & Omit<FieldProps, 'children'>

export const TextField = ({ label, error, hint, ...props }: TextFieldProps) => (
  <Field label={label} error={error} hint={hint}>
    {(control) => <textarea rows={3} className={`${inputLook} block resize-y`} {...control} {...props} />}
  </Field>
)

/** Finds a date that's only partly typed. The browser reports it as blank, which would lose it silently. */
export const unfinishedDate = (form: HTMLFormElement) =>
  [...form.elements].find((element) => element instanceof HTMLInputElement && element.validity.badInput) as
    | HTMLInputElement
    | undefined
