import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// The frontend, its end-to-end tests, and the scripts that run everything.
export default defineConfig([
  globalIgnores(['**/dist/', 'course/', 'community_contributions/', 'docs/', 'data/', 'test-results/', '**/coverage/']),
  js.configs.recommended,
  tseslint.configs.recommended,
  { rules: { complexity: ['error', 15] } },
  {
    files: ['frontend/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
  },
  { files: ['scripts/**/*.mjs', '.claude/hooks/*.mjs'], languageOptions: { globals: globals.node } },
  // Turns off the rules that Prettier's formatting would break. It has to be last.
  prettier,
])
