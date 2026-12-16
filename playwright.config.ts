import { defineConfig, devices } from '@playwright/test';

/** Env for the dev server under test: the contact form never sends real mail (dry run) and isn't rate limited. */
export const E2E_ENV = {
  MAILGUN_API_KEY: 'test',
  MAILGUN_DOMAIN: 'mg.example.test',
  MAILGUN_REGION: 'eu',
  CONTACT_TO_EMAIL: 'to@example.test',
  CONTACT_FROM_EMAIL: 'Site contact <contact@mg.example.test>',
  CONTACT_DRY_RUN: 'true',
  CONTACT_RATE_LIMIT: '1000',
};

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4321',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm astro dev --port 4321',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
    env: E2E_ENV,
    timeout: 120_000,
  },
});
