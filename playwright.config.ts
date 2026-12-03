import { defineConfig, devices } from '@playwright/test';

// An explicit IPv4 host: with "localhost", the browser may reach a different server
// listening on [::1] at the same port (seen with several worktrees running dev servers).
const origin = 'http://127.0.0.1:4334';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // One dev server renders every page on demand; locally it shares the machine with other work.
  workers: process.env.CI ? undefined : 2,
  timeout: 30_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: origin,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Tests run against the dev server because `astro preview` refuses this site:
    // "The @astrojs/vercel adapter does not support the preview command." (Astro 7).
    command: 'pnpm exec astro dev --host 127.0.0.1 --port 4334',
    url: `${origin}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
