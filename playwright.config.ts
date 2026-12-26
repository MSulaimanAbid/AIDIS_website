/**
 * @file Playwright configuration for the browser (end-to-end) tests in tests/e2e.
 *
 * What it does: builds a list of browsers/devices to test, starts the
 * production server on port 3100 with test-only settings, and points it at a
 * throwaway database.
 *
 * Why it exists: checks the real site in several browsers and screen sizes
 * without touching development or production data.
 */
import { defineConfig, devices } from "@playwright/test";

// Own port, so tests never hit a dev server already running on 3000.
const PORT = 3100;

/** Separate throwaway database for browser tests; reset before each run. */
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  "postgres://aidis:aidis_local_password@localhost:5432/aidis_e2e_test";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  // On CI: fail if a `test.only` was left in, retry once, and use GitHub-style output.
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  // Roadmap §11.1: Chrome, Safari (WebKit), Firefox; iPhone and Android; 1440/768/390/320 px.
  // `desktop` and `mobile` (Chromium) run everything; the others run the cross-browser checks
  // (tests that are behaviour-only skip themselves outside `desktop`).
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
    {
      name: "tablet",
      use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "safari",
      use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } },
    },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
  // Runs the built app (`npm run start`), so a build must exist first.
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    // Test-only values; real values come from the host's secret store.
    env: {
      APP_ENV: "development",
      APP_ORIGIN: `http://localhost:${PORT}`,
      DATABASE_URL: E2E_DATABASE_URL,
      SESSION_SECRET: "e2e-only-session-secret-not-used-anywhere-else",
      DEV_LOGIN_ENABLED: "true",
      // Tests use the development sign-in only; never reach Clerk's servers.
      CLERK_DISABLED: "true",
      MAIL_PROVIDER: "console",
      MAIL_FROM: "AIDIS Test <no-reply@example.invalid>",
      INQUIRY_NOTIFICATION_TO: "studio@example.invalid",
    },
  },
});
