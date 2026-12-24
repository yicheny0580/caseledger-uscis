import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

// macOS 27 protects the user's Firefox data even when Playwright supplies a
// temporary profile. Keep the test browser's app data separate (Mozilla 2069536).
if (process.platform === 'darwin') process.env.MOZ_APP_DATA = resolve('test-results/firefox-data')

export default defineConfig({
  testDir: 'tests/browser',
  use: {
    serviceWorkers: 'block',
    timezoneId: 'America/New_York',
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  forbidOnly: true,
  timeout: process.env.CI ? 60000 : 20000,
  expect: { timeout: process.env.CI ? 15000 : 5000 },
  workers: process.env.CI ? 2 : 3,
  reporter: 'list',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    // The first cases timed out when three Firefox workers started together on CI.
    { name: 'firefox', workers: 1, use: { browserName: 'firefox' } },
  ],
})
