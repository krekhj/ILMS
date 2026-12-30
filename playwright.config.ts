import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testDir: "./tests",
  outputDir: "output/test-results",
  testMatch: "**/*.spec.ts",
  timeout: 45000,
  workers: 1,
  use: {
    actionTimeout: 5000,
    baseURL: process.env.TEST_ORIGIN ?? "http://127.0.0.1:3189",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
    },
  },
});
