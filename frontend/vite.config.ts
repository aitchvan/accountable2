import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const api = `http://127.0.0.1:${process.env.ACCOUNTABLE_API_PORT || 8000}`
const server = {
  host: '127.0.0.1',
  port: Number(process.env.ACCOUNTABLE_WEB_PORT || 5173),
  strictPort: true,
  proxy: { '/api': api },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server,
  preview: server,
  build: { chunkSizeWarningLimit: 2000 },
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
})
