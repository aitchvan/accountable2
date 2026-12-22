import { Dialog } from 'radix-ui'
import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { InputField } from '../../components/Field'
import { CANT_REACH_SIGN_IN, SignInFailed } from './session'

type Props = {
  /** The whole page, when nobody is signed in; a dialog over the app, when the session ended. */
  variant?: 'page' | 'dialog'
  onSignIn: (email: string, password: string) => Promise<void>
}

const ENDED_NOTE = 'Your session has ended. Sign in again to keep going. What you typed is still here.'

/** The one screen people see before the app. There's no sign-up: people are added in Supabase's dashboard (U3). */
export function SignInScreen({ variant = 'page', onSignIn }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setMessage(null)
    try {
      await onSignIn(email.trim(), password)
    } catch (error) {
      // The email stays in the form (U2). The password is cleared, so it's typed again.
      setPassword('')
      setMessage(error instanceof SignInFailed ? error.message : CANT_REACH_SIGN_IN)
    } finally {
      setPending(false)
    }
  }

  const title = <h1 className="font-serif text-title">Accountable</h1>
  const panel = (
    <form onSubmit={submit} className="bg-surface shadow-panel rounded-panel flex w-full max-w-sm flex-col gap-4 p-8">
      {variant === 'dialog' ? <Dialog.Title asChild>{title}</Dialog.Title> : title}
      {variant === 'dialog' && <p className="text-ink-soft">{ENDED_NOTE}</p>}
      <InputField
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <InputField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      {message && (
        <p role="alert" className="text-alert-dark font-medium">
          {message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )

  if (variant === 'dialog') {
    // A modal of its own, so it takes focus from the form underneath. It can't be dismissed: only signing in ends it.
    return (
      <Dialog.Root open>
        <Dialog.Portal>
          <Dialog.Overlay className="bg-veil fixed inset-0 z-[100]" />
          <Dialog.Content
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 outline-none"
            onEscapeKeyDown={(event) => event.preventDefault()}
            onPointerDownOutside={(event) => event.preventDefault()}
            onInteractOutside={(event) => event.preventDefault()}
          >
            {panel}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    )
  }
  return <main className="bg-page flex min-h-screen items-center justify-center p-4">{panel}</main>
}
