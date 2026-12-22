// The build's settings. The production build refuses the test account; the others get the right values.
import { describe, expect, it } from 'vitest'
import { buildDefines } from '../../vite.settings'

const SUPABASE = { SUPABASE_URL: 'https://abc.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' }

describe('the build settings', () => {
  it('refuses the test account in a production build', () => {
    expect(() => buildDefines('production', { ACCOUNTABLE_TEST_AUTH: '1' })).toThrow('production build refuses')
  })

  it('builds the test account into a development build only when asked', () => {
    const defines = buildDefines('development', { ACCOUNTABLE_TEST_AUTH: '1', ...SUPABASE })
    expect(defines['import.meta.env.VITE_TEST_SIGN_IN']).toBe('"1"')
    expect(defines['import.meta.env.VITE_SUPABASE_URL']).toBe('""')
  })

  it('builds with the Supabase settings and no test account otherwise', () => {
    const defines = buildDefines('production', SUPABASE)
    expect(defines['import.meta.env.VITE_TEST_SIGN_IN']).toBe('"0"')
    expect(defines['import.meta.env.VITE_SUPABASE_URL']).toBe('"https://abc.supabase.co"')
    expect(defines['import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY']).toBe('"sb_publishable_test"')
  })
})
