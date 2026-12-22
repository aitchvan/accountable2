// The test account. It's included only in a build made with ACCOUNTABLE_TEST_AUTH=1, which the production build refuses
// (vite.config.ts). It never calls Supabase, and it uses no real password.
import { SignInFailed, WRONG_CREDENTIALS, type AuthBackend, type Session } from './session'

export const TEST_EMAIL = 'test.person@example.com'
export const TEST_PASSWORD = 'accountable-test-password'
// The same token backend/auth/fake_sign_in.py accepts.
const TEST_TOKEN = 'accountable-test-session'
const STORAGE_KEY = 'accountable-test-session'

const testSession: Session = { token: TEST_TOKEN, email: TEST_EMAIL, displayName: 'Test Person' }

export const testAuthBackend: AuthBackend = {
  async currentSession() {
    return localStorage.getItem(STORAGE_KEY) ? testSession : null
  },
  async signIn(email, password) {
    if (email !== TEST_EMAIL || password !== TEST_PASSWORD) throw new SignInFailed(WRONG_CREDENTIALS)
    localStorage.setItem(STORAGE_KEY, '1')
    return testSession
  },
  async signOut() {
    localStorage.removeItem(STORAGE_KEY)
  },
  // The test session doesn't expire by itself; a test ends it by making the API refuse.
  onSessionEnd: () => () => {},
}
