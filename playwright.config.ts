import { defineConfig } from '@playwright/test'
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
  // Playwright's Firefox build cannot open a temporary profile on macOS 27.
  // CI runs all engines on Linux (microsoft/playwright#42768).
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    // The first cases timed out when three Firefox workers started together on CI.
    ...(process.platform === 'darwin'
      ? []
      : [{ name: 'firefox', workers: 1, use: { browserName: 'firefox' as const } }]),
  ],
})
