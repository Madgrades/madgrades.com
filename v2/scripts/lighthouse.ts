// Runs Lighthouse (mobile, simulated throttling) on the key pages of a
// production build and fails on the budgets in docs/PERFORMANCE.md. Start
// the build first (`npm run build && npm run preview`), then run this with
// BASE_URL pointing at it. Reports land in lighthouse/. With GA4_ID and
// ADSENSE_CLIENT set on the server, the budgets cover analytics and ads too;
// their hits are blocked so test runs never reach GA4's reports. For each
// page it prints what blocked the main thread, by script.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";
import { checkHeaders, stagingCookieHeader } from "./check-identity.ts";

const base = process.env.BASE_URL ?? "http://localhost:4321";
const pages: Record<string, string> = {
  home: "/",
  search: "/search?query=calculus",
  course: "/courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a",
  explore: "/explore/courses",
  about: "/about",
};
// Analytics hits, so measuring with GA4 configured records no visits.
const blockedUrlPatterns = [
  "*google-analytics.com/g/collect*",
  "*analytics.google.com/g/collect*",
];

/**
 * Main-thread blocking by script: each long task's time over 50 ms, which
 * is what Total Blocking Time adds up (within its window), so the biggest
 * causes show without opening the report.
 */
function blockingByScript(
  audits: Record<string, { details?: unknown } | undefined>,
): [string, number][] {
  const tasks =
    (
      audits["long-tasks"]?.details as
        { items?: { url: string; duration: number }[] } | undefined
    )?.items ?? [];
  const byScript = new Map<string, number>();
  for (const task of tasks) {
    const script = task.url.replace(/^https?:\/\//, "").split("?")[0] ?? "";
    byScript.set(
      script,
      (byScript.get(script) ?? 0) + Math.max(0, task.duration - 50),
    );
  }
  return [...byScript].filter(([, ms]) => ms > 0).sort((a, b) => b[1] - a[1]);
}
const budget = {
  lcpMs: 1500,
  cls: 0,
  tbtMs: 100,
  score: 95,
  jsKb: 30,
  ttfbMs: 200,
};

// A throwaway profile; without one chrome-launcher picks a path that can
// land inside the checkout under WSL.
const profile = mkdtempSync(join(tmpdir(), "lighthouse-"));
const chrome = await chromeLauncher.launch({
  chromePath: chromium.executablePath(),
  userDataDir: profile,
  chromeFlags: ["--headless=new", "--no-sandbox"],
});
mkdirSync("lighthouse", { recursive: true });
let failed = false;
try {
  for (const [name, path] of Object.entries(pages)) {
    // The first load fills the server's response cache; budgets are for
    // the second, as Cloudflare and the cache serve almost every visit. It
    // is the run's only load that calls the API, so only it sends the
    // check key; Lighthouse would send it to every third-party host too.
    await fetch(`${base}${path}`, { headers: checkHeaders() });
    // Three runs, judged by the one with the median LCP, so one noisy run
    // neither fails nor passes the budget.
    const runs = [];
    for (let run = 0; run < 3; run++) {
      const outcome = await lighthouse(`${base}${path}`, {
        port: chrome.port,
        output: "html",
        onlyCategories: ["performance"],
        blockedUrlPatterns,
        // Keeps the browser on the beta rather than madgrades.com. Sent to
        // every host, which is why it is the staging cookie only.
        extraHeaders: { cookie: stagingCookieHeader },
      });
      if (outcome === undefined) {
        throw new Error(`Lighthouse returned nothing for ${name}`);
      }
      runs.push(outcome);
    }
    runs.sort(
      (a, b) =>
        (a.lhr.audits["largest-contentful-paint"]?.numericValue ?? 0) -
        (b.lhr.audits["largest-contentful-paint"]?.numericValue ?? 0),
    );
    const result = runs[1];
    if (result === undefined) {
      throw new Error(`Lighthouse returned nothing for ${name}`);
    }
    writeFileSync(`lighthouse/${name}.html`, String(result.report));
    const audits = result.lhr.audits;
    const numeric = (id: string) => audits[id]?.numericValue ?? Number.NaN;
    // The site's own scripts; analytics and ads are reported apart, as
    // their size is Google's and not the site's to budget.
    const requests =
      (
        audits["network-requests"]?.details as
          | {
              items?: {
                url: string;
                resourceType?: string;
                transferSize?: number;
              }[];
            }
          | undefined
      )?.items ?? [];
    const scriptBytes = (own: boolean) =>
      requests
        .filter(
          (r) =>
            r.resourceType === "Script" &&
            (new URL(r.url).origin === new URL(base).origin) === own,
        )
        .reduce((sum, r) => sum + (r.transferSize ?? 0), 0);
    const scripts = scriptBytes(true);
    const thirdPartyScripts = scriptBytes(false);
    const measured = {
      score: Math.round((result.lhr.categories.performance?.score ?? 0) * 100),
      lcpMs: Math.round(numeric("largest-contentful-paint")),
      cls: Number(numeric("cumulative-layout-shift").toFixed(3)),
      tbtMs: Math.round(numeric("total-blocking-time")),
      ttfbMs: Math.round(numeric("server-response-time")),
      jsKb: Number((scripts / 1024).toFixed(1)),
    };
    const misses = [
      measured.score < budget.score && "score",
      measured.lcpMs >= budget.lcpMs && "LCP",
      measured.cls > budget.cls && "CLS",
      measured.tbtMs >= budget.tbtMs && "TBT",
      measured.ttfbMs >= budget.ttfbMs && "TTFB",
      measured.jsKb > budget.jsKb && "JS",
    ].filter((m) => m !== false);
    failed ||= misses.length > 0;
    console.log(
      `${misses.length === 0 ? "✓" : "✘"} ${name}: score ${String(measured.score)}, LCP ${String(measured.lcpMs)} ms, CLS ${String(measured.cls)}, TBT ${String(measured.tbtMs)} ms, TTFB ${String(measured.ttfbMs)} ms, JS ${String(measured.jsKb)} KB (third-party ${(thirdPartyScripts / 1024).toFixed(1)} KB)${misses.length === 0 ? "" : ` (over: ${misses.join(", ")})`}`,
    );
    for (const [script, ms] of blockingByScript(audits)) {
      console.log(`    blocking ${String(Math.round(ms))} ms: ${script}`);
    }
  }
} finally {
  chrome.kill();
  rmSync(profile, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
