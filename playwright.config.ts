import { defineConfig } from '@playwright/test'

const compare = process.env.PSR_COMPARE === '1'

export default defineConfig({
  testDir: './tests',
  testMatch: compare ? 'comparison.spec.ts' : ['obsidian.spec.ts', 'portfolio.spec.ts'],
  timeout: 45_000,
  expect: { timeout: 8_000 },
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: process.env.PSR_BROWSER_CHANNEL,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run ${compare ? 'dev' : 'preview'} -- --host 127.0.0.1 --port 4173 --strictPort`,
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
