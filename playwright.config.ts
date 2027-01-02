import { defineConfig, devices } from '@playwright/test';

// The browser tests run against the example app's production build and the fake server. They never reach a real
// organisation; `npm run build` must have run first (the `e2e` job of CI does it).
export default defineConfig({
  testDir: 'e2e',
  // A test runs axe several times on a card that changes state in between; a loaded machine needs more than 30 s
  timeout: 60_000,
  // One at a time: the tests share one fake server, and a test that moves a card or switches its behaviour must not
  // meet another one halfway
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4185', trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Where the Chromium that Playwright downloads cannot run (NixOS), point this at an installed Chrome
        ...(process.env['OY_CHROME_PATH'] === undefined
          ? {}
          : { launchOptions: { executablePath: process.env['OY_CHROME_PATH'] } }),
      },
    },
  ],
  webServer: [
    {
      command: 'node scripts/fake-server.mjs',
      url: 'http://localhost:4032/__demo',
      reuseExistingServer: !process.env['CI'],
    },
    {
      command: 'npm run example:build && npx vite preview --config example/vite.config.ts',
      url: 'http://localhost:4185/',
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  ],
});
