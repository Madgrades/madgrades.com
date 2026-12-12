import { defineConfig, devices } from "@playwright/test";
import { checkCookies } from "./scripts/check-identity.ts";
import { betaWelcomeKey } from "./src/site/whats-new/whats-new-seen.ts";

/**
 * End-to-end journeys and page screenshots against a running site and API.
 * Locally they reuse `npm run dev` (with the API proxy on); set BASE_URL to
 * point at another server. `npm run e2e:hermetic` (scripts/e2e.ts) sets
 * E2E_HERMETIC: it starts the production build itself, and the browser
 * resolves no host but the site's, so nothing reaches the internet.
 */
const baseURL = process.env.BASE_URL ?? "http://localhost:4321";
const hermetic = process.env.E2E_HERMETIC === "true";
const ci = process.env.CI !== undefined;
/** The page budgets, which time server renders (the `budget` project). */
const budgetSpec = "e2e/page-budget.spec.ts";
// Against a deployed site, such as the beta, every browser is one of our
// checks: it carries the staging cookie, so the beta serves it rather than
// sending it to madgrades.com, and the check key, so its pages never spend
// real visitors' API budget.
const cookies = checkCookies(baseURL);
// The beta opens a one-time welcome over the first page a browser loads,
// which would cover what each test clicks; our checks have seen it.
const origins =
  cookies.length > 0
    ? [
        {
          origin: new URL(baseURL).origin,
          localStorage: [{ name: betaWelcomeKey, value: "shown" }],
        },
      ]
    : [];

export default defineConfig({
  testDir: ".",
  testMatch: ["e2e/**/*.spec.ts", "src/**/*.golden.spec.ts"],
  snapshotPathTemplate: "{testDir}/{testFileDir}/screenshots/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: ci,
  retries: 0,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : [["list"]],
  timeout: 60_000,
  expect: {
    toHaveScreenshot: {
      threshold: 0.25,
      maxDiffPixelRatio: 0.03,
      animations: "disabled",
    },
  },
  use: {
    baseURL,
    trace: "retain-on-failure",
    ...(cookies.length > 0 ? { storageState: { cookies, origins } } : {}),
    launchOptions: hermetic
      ? {
          args: [
            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost",
          ],
        }
      : {},
  },
  projects: [
    {
      name: "desktop",
      use: { viewport: { width: 1366, height: 900 } },
      testIgnore: budgetSpec,
    },
    { name: "phone", use: { ...devices["Pixel 7"] }, testIgnore: budgetSpec },
    // Render times are only comparable on an idle server: with the other
    // specs' browsers rendering pages alongside, PSYCH 202's fastest warm
    // render took twice as long (#703). So the budgets run last, alone.
    {
      name: "budget",
      testMatch: budgetSpec,
      dependencies: ["desktop", "phone"],
    },
  ],
  webServer: {
    // The hermetic run's settings come from scripts/e2e.ts, not v2/.env.
    command: hermetic ? "node dist/server/start.mjs" : "npm run dev",
    // A static file, so readiness does not depend on any page or the API.
    url: `${baseURL}/favicon.ico`,
    reuseExistingServer: !hermetic,
    timeout: 120_000,
  },
});
