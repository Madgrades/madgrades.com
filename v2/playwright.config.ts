import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end journeys and page screenshots against a running site and API.
 * Locally they reuse `npm run dev` (with the API proxy on); set BASE_URL to
 * point at another server.
 */
const baseURL = process.env.BASE_URL ?? "http://localhost:4321";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: process.env.CI !== undefined,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run dev",
    // A static file, so readiness does not depend on any page or the API.
    url: `${baseURL}/favicon.ico`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
