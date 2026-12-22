import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { listenForSessionEnd, setSessionToken } from './tokens'
import { loadAuthBackend, type AuthBackend, type Session } from './session'
import { AuthContext } from './AuthContext'
import { SignInScreen } from './SignInScreen'

/**
 * loading: nothing yet. signed-out: the sign-in screen, and no page is drawn (U1).
 * signed-in: the app. ended: the session ran out while someone was working. The app stays as it was,
 * and the sign-in screen opens over it, so nothing typed is lost (U7).
 */
type Phase = 'loading' | 'signed-out' | 'signed-in' | 'ended'

type Props = { children: ReactNode; loadBackend?: () => Promise<AuthBackend> }

export function AuthGate({ children, loadBackend = loadAuthBackend }: Props) {
  const queryClient = useQueryClient()
  const [phase, setPhase] = useState<Phase>('loading')
  const [session, setSession] = useState<Session | null>(null)
  const [backend, setBackend] = useState<AuthBackend | null>(null)

  useEffect(() => {
    let active = true
    let stopListening = () => {}
    const endIfSignedIn = () => {
      setSessionToken(null)
      setPhase((current) => (current === 'signed-in' ? 'ended' : current))
    }
    listenForSessionEnd(endIfSignedIn)
    loadBackend().then(async (loaded) => {
      if (!active) return
      setBackend(loaded)
      stopListening = loaded.onSessionEnd(endIfSignedIn)
      const current = await loaded.currentSession()
      if (!active) return
      if (current) becomeSignedIn(current)
      else setPhase('signed-out')
    })
    return () => {
      active = false
      stopListening()
      listenForSessionEnd(null)
    }
    // Set up once: the backend doesn't change while the app runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function becomeSignedIn(next: Session) {
    setSessionToken(next.token)
    setSession(next)
    setPhase('signed-in')
  }

  async function signIn(email: string, password: string) {
    if (!backend) throw new Error('The sign-in service is still starting. Try again in a moment.')
    becomeSignedIn(await backend.signIn(email, password))
    // Whatever was fetched while the session was over is out of date now.
    await queryClient.invalidateQueries()
  }

  async function signOut() {
    // Set first, so the session ending as it's signed out isn't shown as a surprise.
    setPhase('signed-out')
    setSessionToken(null)
    setSession(null)
    // Nothing from one person's session is kept for the next.
    queryClient.clear()
    await backend?.signOut()
  }

  if (phase === 'loading') return null
  if (phase === 'signed-out' || !session) return <SignInScreen onSignIn={signIn} />
  return (
    <AuthContext.Provider value={{ session, signOut }}>
      {children}
      {phase === 'ended' && <SignInScreen variant="dialog" onSignIn={signIn} />}
    </AuthContext.Provider>
  )
}
