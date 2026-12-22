// The settings Accountable needs. They come from .env, or from the environment. Used by npm run dev and by the tests.
export const REQUIRED_SETTINGS = ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']

/** The names of the settings that are missing or blank. */
export function missingSettings(env) {
  return REQUIRED_SETTINGS.filter((name) => !env[name] || !env[name].trim())
}

/** Says which settings are missing, and where to add them. */
export function settingsMessage(missing) {
  return (
    `Accountable needs ${missing.length === 1 ? 'a setting' : 'these settings'} that ${missing.length === 1 ? 'is' : 'are'} missing: ` +
    `${missing.join(', ')}.\n` +
    'Add them to a file named .env in the accountable folder, next to package.json. ' +
    'The file .env.example lists them. Fill in the values from your Supabase project, then run npm run dev again.'
  )
}
