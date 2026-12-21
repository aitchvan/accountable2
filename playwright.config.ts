import { defineConfig } from '@playwright/test'

// Each worker starts its own servers, ports and temporary database: see e2e/fixtures.ts.
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  globalSetup: './e2e/build.ts',
  fullyParallel: true,
  // A leftover test.only would quietly leave out every other test.
  forbidOnly: true,
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  // CI uploads the report when something fails. scripts/test.mjs says which folder it goes in.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    channel: 'chrome',
    actionTimeout: 10_000,
    viewport: { width: 1280, height: 800 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'app', testIgnore: 'speed.spec.ts' },
    // Recording a trace copies the page at every step, which would be measured too.
    { name: 'speed', testMatch: 'speed.spec.ts', workers: 1, use: { trace: 'off' } },
  ],
})
