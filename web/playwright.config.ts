import { defineConfig, devices } from '@playwright/test';

// The compose stack serves the built app here: `docker compose up --build --wait` at the root.
const BASE_URL = 'http://localhost:8080';
const IN_CI = Boolean(process.env.CI);
const CI_RETRIES = 1;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: IN_CI,
  retries: IN_CI ? CI_RETRIES : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  // Chromium only: WebKit does not keep a Secure cookie on http://localhost, so a reload signs out.
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
});
