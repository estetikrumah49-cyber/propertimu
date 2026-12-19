import { defineConfig, devices } from "@playwright/test";

// Smoke tests (PRD M6.1). They run against a production build on port 3100:
//   npm run build && npm run test:e2e
// The dev and production sites share one database, so every row the tests create is
// marked "[E2E]" and removed in global-teardown. Requests carry a fixed documentation IP
// (TEST-NET-3) so the teardown can also remove the rate-limit rows they produced.

export const E2E_IP = "203.0.113.77";
const port = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  // The flows share state (the inquiry sent by one is looked up by the admin test).
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "id-ID",
    extraHTTPHeaders: { "x-forwarded-for": E2E_IP },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /public\.spec\.ts/ },
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /public\.spec\.ts/ },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}/robots.txt`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
