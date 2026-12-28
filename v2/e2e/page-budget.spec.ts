import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import {
  cssBudget,
  htmlBudgets,
  servedCssBytes,
} from "../scripts/html-budgets.ts";

// The heaviest pages' HTML size and warm server render, so the long lists
// they repeat can't creep back as one Astro chunk per row
// (docs/PERFORMANCE.md, "Long lists render as one string"). PSYCH 202 is the
// fixture's busiest course: every term since 1996, over a hundred
// instructors. The `budget` project runs this file once the other specs
// are done (playwright.config.ts), so nothing else is rendering; the render
// is judged by its fastest of 15 warm requests, which runner noise slows
// the least, and the budget fails a page that gets about twice as slow.
const pages = [
  {
    name: "course PSYCH 202",
    path: "/courses/ngri/introduction-to-psychology",
    // 624 KB on 2026-12-12, once instructor tiles drew their shared axes
    // and rows their report icon by reference (#753); 682 KB before. That
    // includes each tile's and spark's grade count (#724) and the GPA by
    // term chart's COVID-19 band (#722). The fixture carries each term's PDF
    // page and CSV lines, as a release does, so every term has a citation
    // row. 705 KB on 2026-12-13, once the enrollment rank, students enrolled
    // each term (a bar per term, its table and per-term sources) and the
    // GPA trend went on for everyone. 682 KB on 2026-12-19, once each term
    // row's report flag became a CSS mask instead of an <svg> (#955).
    maxRawKb: 716,
    maxRenderMs: 25,
  },
  {
    name: "subject COMP SCI",
    path: "/subjects/266/computer-sciences",
    // 444 KB on 2026-12-11, once each of its 59 term rows typeset its GPA
    // calculation as MathML (#671); gzipped, that added about 2 KB. 541 KB
    // on 2026-12-12 with students enrolled each term, which went on for
    // everyone on 2026-12-18: its table and citation list add about 2.4 KB
    // per term over its 41 terms, as the course chart's do. 513 KB on
    // 2026-12-19, once each term row's report flag became a CSS mask (#955).
    maxRawKb: 539,
    maxRenderMs: 16,
  },
  {
    name: "instructor Marc Renault",
    path: "/instructors/vzghw/marc-renault",
    maxRawKb: 195,
    maxRenderMs: 10,
  },
] as const satisfies readonly {
  name: string;
  path: string;
  maxRawKb: number;
  maxRenderMs: number;
}[];

// One worker, in order: the gzipped checks' requests would slow the timed
// renders (fullyParallel is on in playwright.config.ts).
test.describe.configure({ mode: "default" });

const warmups = 10;
const runs = 15;

test.describe("page budgets", { tag: "@journey:course" }, () => {
  test.describe.configure({ mode: "serial" });
  for (const page of pages) {
    test(`${page.name} stays within its HTML and render budget`, async ({
      request,
    }) => {
      for (let i = 0; i < warmups; i++) {
        expect((await request.get(page.path)).status()).toBe(200);
      }
      const times: number[] = [];
      let bytes = 0;
      for (let i = 0; i < runs; i++) {
        const started = performance.now();
        const response = await request.get(page.path);
        bytes = (await response.body()).length;
        times.push(performance.now() - started);
      }
      const renderMs = Math.min(...times);
      console.log(
        `${page.name}: ${(bytes / 1024).toFixed(0)} KB raw, ${renderMs.toFixed(1)} ms fastest`,
      );
      expect(bytes / 1024).toBeLessThanOrEqual(page.maxRawKb);
      expect(renderMs).toBeLessThanOrEqual(page.maxRenderMs);
    });
  }
});

// Each page type's HTML gzipped, CSS included, as a visitor downloads it
// (scripts/html-budgets.ts), so a page can't grow past its budget unseen.
test.describe("gzipped HTML budgets", { tag: "@journey:course" }, () => {
  for (const page of htmlBudgets) {
    test(`${page.name} stays within its gzipped HTML budget`, async ({
      request,
    }) => {
      const response = await request.get(page.path, {
        headers:
          page.labs === undefined ? {} : { cookie: `mg_labs=${page.labs}` },
      });
      expect(response.status()).toBe(200);
      const html = await response.text();
      const kb = gzipSync(html, { level: 9 }).length / 1024;
      const css = await servedCssBytes(html, async (href) =>
        (await request.get(href)).text(),
      );
      console.log(
        `${page.name}: ${kb.toFixed(1)} KB gzipped, CSS ${(css / 1024).toFixed(1)} KB`,
      );
      expect(kb).toBeLessThanOrEqual(page.budgetKb);
      expect(css).toBeLessThanOrEqual(cssBudget);
    });
  }
});
