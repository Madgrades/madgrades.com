// Runs Lighthouse (mobile, simulated throttling) on the key pages of a
// production build and fails on the budgets in docs/PERFORMANCE.md. Start
// the build first (`npm run build && npm run preview`), then run this with
// BASE_URL pointing at it. Reports land in lighthouse/.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";

const base = process.env.BASE_URL ?? "http://localhost:4321";
const pages: Record<string, string> = {
  home: "/",
  search: "/search?query=calculus",
  course: "/courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a",
  explore: "/explore/courses",
};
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
    // the second, as Cloudflare and the cache serve almost every visit.
    await fetch(`${base}${path}`);
    // Three runs, judged by the one with the median LCP, so one noisy run
    // neither fails nor passes the budget.
    const runs = [];
    for (let run = 0; run < 3; run++) {
      const outcome = await lighthouse(`${base}${path}`, {
        port: chrome.port,
        output: "html",
        onlyCategories: ["performance"],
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
    const scripts =
      (
        audits["resource-summary"]?.details as
          | { items?: { resourceType: string; transferSize: number }[] }
          | undefined
      )?.items?.find((i) => i.resourceType === "script")?.transferSize ?? 0;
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
      `${misses.length === 0 ? "✓" : "✘"} ${name}: score ${String(measured.score)}, LCP ${String(measured.lcpMs)} ms, CLS ${String(measured.cls)}, TBT ${String(measured.tbtMs)} ms, TTFB ${String(measured.ttfbMs)} ms, JS ${String(measured.jsKb)} KB${misses.length === 0 ? "" : ` (over: ${misses.join(", ")})`}`,
    );
  }
} finally {
  chrome.kill();
  rmSync(profile, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
