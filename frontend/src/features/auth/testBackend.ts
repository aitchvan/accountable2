// A sign-in service for tests. It keeps the session in memory, and a test can end it.
import { vi } from 'vitest'
import type { AuthBackend, Session } from './session'

export const PERSON: Session = { token: 'token-1', email: 'ana@example.com', displayName: 'Ana Lee' }

export function fakeBackend(start: Session | null = null) {
  let current = start
  const listeners = new Set<() => void>()
  const backend = {
    currentSession: vi.fn(async () => current),
    signIn: vi.fn(async (email: string, password: string) => {
      if (password !== 'right-password') {
        const { SignInFailed, WRONG_CREDENTIALS } = await import('./session')
        throw new SignInFailed(WRONG_CREDENTIALS)
      }
      current = { ...PERSON, email }
      return current
    }),
    signOut: vi.fn(async () => {
      current = null
    }),
    onSessionEnd: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    /** As if Supabase had replaced the token, as it does about hourly. */
    renewToken(token: string) {
      if (current) current = { ...current, token }
    },
    /** As if Supabase had ended the session on its own. */
    endSession() {
      current = null
      for (const listener of listeners) listener()
    },
  }
  return backend satisfies AuthBackend & { endSession: () => void; renewToken: (token: string) => void }
}
