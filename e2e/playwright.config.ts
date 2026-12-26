import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export default defineConfig({
  testDir: ".",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: "https://localhost:8082",
    ignoreHTTPSErrors: true,
    trace: "off",
  },
  webServer: {
    command: "node scripts/e2e-server.mjs",
    cwd: rootDir,
    url: "https://localhost:8082",
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 120000,
  },
  projects: [
    { name: "android", use: { ...devices["Pixel 7"] } },
    { name: "iphone", use: { ...devices["iPhone 12"] } },
  ],
});
