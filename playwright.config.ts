import { defineConfig } from '@playwright/test'

const port = Number(process.env.PSR_TEST_PORT ?? 4173)
const url = 'http://127.0.0.1:' + port
const compare = process.env.PSR_COMPARE === '1'

export default defineConfig({
  testDir: './tests',
  testMatch: compare ? 'comparison.spec.ts' : ['obsidian.spec.ts', 'cinematic-themes.spec.ts', 'portfolio.spec.ts', 'loader.spec.ts', 'identity-laser.spec.ts', 'identity-portrait.spec.ts', 'glow-cursor.spec.ts', 'arsenal.spec.ts'],
  timeout: compare ? 90_000 : 45_000,
  expect: { timeout: 14_000 },
  workers: 1,
  use: {
    baseURL: url,
    channel: process.env.PSR_BROWSER_CHANNEL,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run ${compare ? 'dev' : 'preview'} -- --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
