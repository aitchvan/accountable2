// Signing out with the real Supabase client, because what it does to the stored session offline is the point.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { supabaseBackend } from './session'

const STORED = 'sb-abc-auth-token'
const AN_HOUR = 3600

beforeEach(() => {
  localStorage.setItem(
    STORED,
    JSON.stringify({
      access_token: 'access-1',
      refresh_token: 'refresh-1',
      token_type: 'bearer',
      expires_in: AN_HOUR,
      expires_at: Math.floor(Date.now() / 1000) + AN_HOUR,
      user: { id: 'u-1', email: 'ana@example.com', user_metadata: {} },
    }),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

it('signs out of this browser even when Supabase cannot be reached (U6)', async () => {
  const offline = vi.fn(async () => {
    throw new TypeError('Failed to fetch')
  })
  vi.stubGlobal('fetch', offline)
  const backend = supabaseBackend('https://abc.supabase.co', 'sb_publishable_test')
  expect(await backend.currentSession()).toMatchObject({ email: 'ana@example.com' })

  await backend.signOut()

  expect(offline).toHaveBeenCalled()
  expect(localStorage.getItem(STORED)).toBeNull()
  expect(await backend.currentSession()).toBeNull()
})
