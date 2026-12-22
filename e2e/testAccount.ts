// The test account. Only a test build has it (ACCOUNTABLE_TEST_AUTH=1), and it never reaches Supabase.
// These match frontend/src/features/auth/testSession.ts and backend/auth/fake_sign_in.py.
export const TEST_EMAIL = 'test.person@example.com'
export const TEST_PASSWORD = 'accountable-test-password'
export const TEST_TOKEN = 'accountable-test-session'

/** The environment a test build runs in. Supabase's settings are removed, so no test can reach it. */
export function testSettings(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, ...rest } = env
  void SUPABASE_URL
  void SUPABASE_PUBLISHABLE_KEY
  return { ...rest, ACCOUNTABLE_TEST_AUTH: '1' }
}
