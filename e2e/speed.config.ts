// Speed check (T-260, budgets in docs/engineering.md section 8). Times a
// production build on a slow phone: CPU 4 times slower and Slow 4G.
// Run with `npm run speed`. CI fails when a budget is missed.
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: '*.speed.ts',
  // One at a time, so tests don't slow each other down.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:5198', trace: 'off' },
  webServer: {
    command: 'npx vite build --config e2e/vite.config.ts --logLevel error && npx vite preview --config e2e/vite.config.ts',
    url: 'http://localhost:5198',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    cwd: '..',
  },
})
