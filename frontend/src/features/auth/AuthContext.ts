import { createContext, useContext } from 'react'
import type { Session } from './session'

export type Auth = { session: Session; signOut: () => Promise<void> }

export const AuthContext = createContext<Auth | null>(null)

/** The person signed in. Only used below AuthGate, which shows the sign-in screen until someone is. */
export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth is used only below AuthGate.')
  return auth
}
