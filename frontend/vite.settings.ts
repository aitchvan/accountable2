// The settings a build gets, as Vite's `define` values. Kept apart from vite.config.ts so the tests can check them.

export type Settings = Record<string, string | undefined>

/** Only these reach the browser. The publishable key is meant to be public; no other setting is passed on. */
export function buildDefines(mode: string, settings: Settings): Record<string, string> {
  const testSignIn = settings.ACCOUNTABLE_TEST_AUTH === '1'
  // The test account must never be in a production build, even by mistake.
  if (mode === 'production' && testSignIn) {
    throw new Error('ACCOUNTABLE_TEST_AUTH is on, which the production build refuses. Turn it off, then build again.')
  }
  // A test build never calls Supabase, so it carries no Supabase settings.
  return {
    'import.meta.env.VITE_TEST_SIGN_IN': JSON.stringify(testSignIn ? '1' : '0'),
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(testSignIn ? '' : (settings.SUPABASE_URL ?? '')),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(
      testSignIn ? '' : (settings.SUPABASE_PUBLISHABLE_KEY ?? ''),
    ),
  }
}
