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
  timeout: 20000,
  workers: 3,
  reporter: 'list',
  // Playwright's Firefox build cannot open a temporary profile on macOS 27.
  // CI runs all engines on Linux (microsoft/playwright#42768).
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    ...(process.platform === 'darwin'
      ? []
      : [{ name: 'firefox', use: { browserName: 'firefox' as const } }]),
  ],
})
