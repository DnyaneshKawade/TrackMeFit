// Browser tests (T-054): the real screens in Chromium at phone size, with
// in-memory stores instead of the database. Run with `npm run e2e`.
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:5199', trace: 'retain-on-failure' },
  webServer: { command: 'npx vite --config e2e/vite.config.ts', url: 'http://localhost:5199', reuseExistingServer: !process.env.CI },
})
