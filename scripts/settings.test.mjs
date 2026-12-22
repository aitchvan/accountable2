// Tests the settings check. Runs with `node --test`, as part of npm test.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { REQUIRED_SETTINGS, missingSettings, settingsMessage } from './settings.mjs'

const complete = {
  DATABASE_URL: 'postgresql://user:pass@example.supabase.com:5432/postgres',
  SUPABASE_URL: 'https://abc.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
}

test('the three settings are the ones the app needs', () => {
  assert.deepEqual(REQUIRED_SETTINGS, ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'])
})

test('nothing is missing when all three are set', () => {
  assert.deepEqual(missingSettings(complete), [])
})

test('every missing setting is named', () => {
  assert.deepEqual(missingSettings({}), REQUIRED_SETTINGS)
  assert.deepEqual(missingSettings({ ...complete, SUPABASE_URL: '' }), ['SUPABASE_URL'])
})

test('a blank setting counts as missing', () => {
  assert.deepEqual(missingSettings({ ...complete, DATABASE_URL: '   ' }), ['DATABASE_URL'])
})

test('the message names each missing setting and says where to add it', () => {
  const message = settingsMessage(['DATABASE_URL', 'SUPABASE_URL'])
  assert.match(message, /DATABASE_URL, SUPABASE_URL/)
  assert.match(message, /\.env/)
  assert.match(message, /\.env\.example/)
})

test('the message reads naturally for one setting', () => {
  assert.match(settingsMessage(['SUPABASE_URL']), /a setting that is missing: SUPABASE_URL/)
})
