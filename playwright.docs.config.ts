import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

// Screenshots for docs/PANDUAN-ADMIN.md (PRD M6.4), not a test suite:
//   npm run build && npm run docs:screenshots
// Same temp admin, "[E2E]" sample rows and cleanup as the smoke tests.

export default defineConfig({
  ...base,
  testDir: "tests/docs",
  timeout: 120_000,
  projects: [
    {
      name: "docs",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
});
