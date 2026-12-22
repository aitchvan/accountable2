// Supabase Auth in the browser. The browser holds only the publishable key and the person's session (U4).
import { createClient, type Session as SupabaseSession, type User } from '@supabase/supabase-js'

export type Session = { token: string; email: string; displayName: string | null }

export interface AuthBackend {
  /** The session as it is now, renewed first if its token has expired. */
  currentSession(): Promise<Session | null>
  /** Throws SignInFailed with a message for the person, when the email or password isn't accepted. */
  signIn(email: string, password: string): Promise<Session>
  /** Ends the session in this browser, with or without a connection. */
  signOut(): Promise<void>
  /** Calls the listener when the session ends on its own, such as when it can't be renewed. */
  onSessionEnd(listener: () => void): () => void
}

export const WRONG_CREDENTIALS = "That email or password isn't right. Check them and try again."
export const CANT_REACH_SIGN_IN =
  "Accountable can't reach its sign-in service. Check your internet connection, then try again."

export class SignInFailed extends Error {}

/** The name Supabase holds for a person. The same rule as the server's, so the two agree (U10). */
function displayNameOf(user: User): string | null {
  const metadata = user.user_metadata ?? {}
  for (const key of ['display_name', 'full_name', 'name']) {
    const value = metadata[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

function toSession(session: SupabaseSession | null): Session | null {
  if (!session) return null
  return { token: session.access_token, email: session.user.email ?? '', displayName: displayNameOf(session.user) }
}

function requireSetting(name: string, value: string | undefined): string {
  if (!value) throw new Error(`This copy of Accountable has no ${name}. Build it with ${name} set, then try again.`)
  return value
}

export function supabaseBackend(url: string, key: string): AuthBackend {
  const client = createClient(url, key)
  return {
    async currentSession() {
      const { data } = await client.auth.getSession()
      return toSession(data.session)
    },
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password })
      if (error) {
        // Supabase refuses a wrong password with a 400. Anything else means it couldn't be reached.
        throw new SignInFailed(error.status === 400 ? WRONG_CREDENTIALS : CANT_REACH_SIGN_IN)
      }
      return toSession(data.session) as Session
    },
    async signOut() {
      // `local` removes the session from this browser before it calls Supabase. The default waits for Supabase first, and
      // keeps the session when that fails. An error here only means Supabase couldn't be told: this browser is signed out.
      await client.auth.signOut({ scope: 'local' })
    },
    onSessionEnd(listener) {
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') listener()
      })
      return () => data.subscription.unsubscribe()
    },
  }
}

/** The backend for this build: the test account in a test build, Supabase otherwise. */
export async function loadAuthBackend(): Promise<AuthBackend> {
  if (import.meta.env.VITE_TEST_SIGN_IN === '1') {
    const { testAuthBackend } = await import('./testSession')
    return testAuthBackend
  }
  return supabaseBackend(
    requireSetting('SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL),
    requireSetting('SUPABASE_PUBLISHABLE_KEY', import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY),
  )
}
