import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 3100)
const baseURL = `http://localhost:${PORT}`
// E2E_PROD=1 runs the suite against the built production server + built realtime
// service instead of the dev servers. Requires `bun run build` beforehand.
const prod = process.env.E2E_PROD === '1'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: prod ? 'bun prod-server.ts' : 'bun run dev',
      cwd: 'apps/web',
      env: prod ? { PORT: String(PORT) } : { WEB_PORT: String(PORT) },
      url: `${baseURL}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: prod ? 'bun dist/index.js' : 'bun src/index.ts',
      cwd: 'apps/realtime',
      // A WS server doesn't answer plain HTTP, so wait on the TCP port instead.
      port: 3003,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: prod ? 'bun dist/index.js' : 'bun src/index.ts',
      cwd: 'apps/api',
      url: 'http://localhost:3001/health',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: prod ? 'bun dist/index.js' : 'bun src/index.ts',
      cwd: 'apps/graphql',
      port: 3002,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
})
