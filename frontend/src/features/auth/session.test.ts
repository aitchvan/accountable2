import { afterEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    onAuthStateChange: vi.fn(),
  },
}))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => client }))

import { CANT_REACH_SIGN_IN, SignInFailed, WRONG_CREDENTIALS, loadAuthBackend, supabaseBackend } from './session'

const user = (metadata: Record<string, unknown> = {}) => ({
  access_token: 'access-1',
  user: { email: 'ana@example.com', user_metadata: metadata },
})

afterEach(() => vi.clearAllMocks())

describe('the Supabase sign-in', () => {
  const backend = supabaseBackend('https://abc.supabase.co', 'sb_publishable_test')

  it('gives the session token and the display name', async () => {
    client.auth.signInWithPassword.mockResolvedValue({ data: { session: user({ full_name: 'Ana Lee' }) }, error: null })
    expect(await backend.signIn('ana@example.com', 'pw')).toEqual({
      token: 'access-1',
      email: 'ana@example.com',
      displayName: 'Ana Lee',
    })
  })

  it('has no display name when the person has none', async () => {
    client.auth.getSession.mockResolvedValue({ data: { session: user() } })
    expect(await backend.currentSession()).toMatchObject({ displayName: null })
  })

  it('says a wrong password plainly', async () => {
    client.auth.signInWithPassword.mockResolvedValue({ data: null, error: { status: 400, message: 'Invalid' } })
    await expect(backend.signIn('ana@example.com', 'nope')).rejects.toThrow(WRONG_CREDENTIALS)
    await expect(backend.signIn('ana@example.com', 'nope')).rejects.toBeInstanceOf(SignInFailed)
  })

  it('says sign-in is unreachable when Supabase answers with something else', async () => {
    client.auth.signInWithPassword.mockResolvedValue({ data: null, error: { status: 0, message: 'fetch failed' } })
    await expect(backend.signIn('ana@example.com', 'pw')).rejects.toThrow(CANT_REACH_SIGN_IN)
  })

  it('reports a session that ends on its own, and stops listening when asked', () => {
    const unsubscribe = vi.fn()
    let handler: (event: string) => void = () => {}
    client.auth.onAuthStateChange.mockImplementation((callback) => {
      handler = (event: string) => callback(event, null)
      return { data: { subscription: { unsubscribe } } }
    })
    const listener = vi.fn()
    const stop = backend.onSessionEnd(listener)
    handler('TOKEN_REFRESHED')
    expect(listener).not.toHaveBeenCalled()
    handler('SIGNED_OUT')
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
    expect(unsubscribe).toHaveBeenCalled()
  })

  it('signs out through Supabase', async () => {
    await backend.signOut()
    expect(client.auth.signOut).toHaveBeenCalled()
  })
})

describe('the backend for this build', () => {
  it('refuses to start without the Supabase settings, and says which one is missing', async () => {
    await expect(loadAuthBackend()).rejects.toThrow('no SUPABASE_URL')
  })
})
