import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { buildDefines, type Settings } from './vite.settings.ts'

// The settings live in the repository's .env (or the environment), not in this folder.
// The tests read only the environment, which scripts/test.mjs clears, so a developer's .env can't reach them.
const repoRoot = fileURLToPath(new URL('..', import.meta.url))
const env: Settings = process.env.VITEST ? process.env : loadEnv('', repoRoot, '')

const server = {
  host: '127.0.0.1',
  port: Number(env.ACCOUNTABLE_WEB_PORT || 5173),
  strictPort: true,
  proxy: { '/api': `http://127.0.0.1:${env.ACCOUNTABLE_API_PORT || 8000}` },
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server,
  preview: server,
  build: { chunkSizeWarningLimit: 2000 },
  define: buildDefines(mode, env),
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
    allowOnly: false,
    // `npm test` measures coverage, and fails below these. Every file counts, even one that no test loads.
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
      reporter: [['text', { skipFull: true }]],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
}))
