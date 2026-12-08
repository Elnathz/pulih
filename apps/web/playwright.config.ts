import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration for `@pulih/web` E2E (WBS 6.2).
 *
 * Runs against a deployed environment, not a local server: the gate is "Playwright
 * E2E P0 lulus" and staging is the only place where the real middleware, API, and
 * Supabase session behave like production. Override the target with
 * `PLAYWRIGHT_BASE_URL`; it defaults to staging.
 *
 * Privacy (AGENTS 10): screenshots, video, and traces are always off. Staging
 * carries synthetic users but the pages under test include reflection answers and
 * private finance notes, and a trace would replay them onto disk.
 *
 * Serial execution on purpose: the authenticated specs mutate check-in and finance
 * data for one shared E2E user, so parallel workers would race each other.
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "https://dev.mulaipulih.my.id";

export default defineConfig({
  testDir: "./e2e",
  // Nothing is retried: a flaky pass must show up in the report, not be hidden.
  retries: 0,
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "off",
    video: "off",
    screenshot: "off",
    // Staging is public infrastructure; a failed request should surface fast.
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
});
