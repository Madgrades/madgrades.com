import { expect, test, type Page } from "@playwright/test";

// No segment of a segmented control ([data-segmented]) may let its label
// run outside its box or over the next segment, and all segments of one
// control are one height. Spanish's "Todo el historial | Últimos 5 años |
// Últimos 10 años" once overlapped in the course filter sheet at 360 px.
// The narrowest phone is checked in every language, plus labels stretched
// by half again, so the next long translation wraps instead of overlapping.
const pages = [
  // Course filters, chart Chart | Table toggles and the footer pickers.
  "/courses/gxsj/introduction-to-algorithms",
  // Shortlist Columns | Cards view.
  "/shortlist?courses=gxsj,gmup,kxsx",
];

const locales = [
  { name: "en-US", locale: "en-US", query: "" },
  { name: "es", locale: "es", query: "" },
  { name: "zh-CN", locale: "zh-CN", query: "" },
  // Served only by the dev server; skipped against a production build.
  { name: "pseudo", locale: "en-US", query: "lang=pseudo" },
] as const;

const width = 320;

interface Problem {
  readonly control: string;
  readonly problem: string;
}

/** Every visible segmented control's overflow, overlap or uneven heights. */
function segmentProblems(page: Page): Promise<Problem[]> {
  return page.evaluate(() => {
    const problems: { control: string; problem: string }[] = [];
    for (const group of document.querySelectorAll("[data-segmented]")) {
      const box = group.getBoundingClientRect();
      if (box.width === 0) {
        continue;
      }
      const control = group.getAttribute("aria-label") ?? group.className;
      const segments = [...group.children].filter(
        (el) => el.getBoundingClientRect().width > 0,
      );
      // The look comes from ui/primitives/segmented (docs/DESIGN.md).
      if (!group.classList.contains("segmented")) {
        problems.push({ control, problem: "track lacks .segmented" });
      }
      for (const el of segments) {
        if (!el.classList.contains("segment")) {
          problems.push({
            control,
            problem: `"${el.textContent.trim()}" lacks .segment`,
          });
        }
      }
      const rects = segments.map((el) => el.getBoundingClientRect());
      segments.forEach((el, i) => {
        const rect = rects[i];
        if (rect === undefined) {
          return;
        }
        const label = el.textContent.trim();
        if (el.scrollWidth > el.clientWidth + 1) {
          problems.push({ control, problem: `"${label}" overflows its box` });
        }
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        if (text.left < rect.left - 1 || text.right > rect.right + 1) {
          problems.push({ control, problem: `"${label}" runs outside` });
        }
        const next = rects[i + 1];
        if (next !== undefined && rect.right > next.left + 1) {
          problems.push({ control, problem: `"${label}" overlaps the next` });
        }
      });
      const heights = new Set(rects.map((r) => Math.round(r.height)));
      if (heights.size > 1) {
        problems.push({ control, problem: `heights ${[...heights].join()}` });
      }
      if (box.right > document.documentElement.clientWidth + 1) {
        problems.push({ control, problem: "runs past the screen" });
      }
    }
    return problems;
  });
}

/** Lengthens every segment label by half again, as a longer translation. */
function stretchLabels(page: Page): Promise<void> {
  return page.evaluate(() => {
    for (const group of document.querySelectorAll("[data-segmented]")) {
      const walker = document.createTreeWalker(group, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      while (walker.nextNode()) {
        if (walker.currentNode.textContent?.trim() !== "") {
          texts.push(walker.currentNode as Text);
        }
      }
      for (const node of texts) {
        const label = node.data.trim();
        node.data = `${label} ${label.slice(0, Math.ceil(label.length / 2))}`;
      }
    }
  });
}

test.describe("segmented controls", { tag: "@journey:page-width" }, () => {
  for (const { name, locale, query } of locales) {
    test.describe(`${name} at ${String(width)} px`, () => {
      test.use({ locale, viewport: { width, height: 800 } });

      for (const path of pages) {
        for (const stretched of [false, true]) {
          const title = `${path} labels fit${stretched ? " when 50% longer" : ""}`;
          test(title, async ({ page }, info) => {
            test.skip(info.project.name !== "phone", "phone widths only");
            const separator = path.includes("?") ? "&" : "?";
            const url = query === "" ? path : `${path}${separator}${query}`;
            const response = await page.goto(url);
            expect(response?.status()).toBe(200);
            if (query !== "") {
              const lang = await page.locator("html").getAttribute("lang");
              const pseudo = await page
                .locator("[data-segmented]")
                .first()
                .getAttribute("aria-label");
              test.skip(
                lang !== "en" ||
                  pseudo === null ||
                  /^[\x20-\x7e]*$/.test(pseudo),
                "the pseudo-locale is served only in development",
              );
            }
            const openSheet = page.locator("[data-opens-sheet]").first();
            if (await openSheet.isVisible()) {
              // A click before the sheet's script runs is lost, so retry
              // until the sheet shows (as option-select.ts does).
              const sheet = page.locator("[data-filter-sheet]").first();
              await expect(async () => {
                if (!(await sheet.isVisible())) {
                  await openSheet.click();
                }
                await expect(sheet).toBeVisible({ timeout: 1000 });
              }).toPass();
              await expect(sheet.locator(".timeframe-presets")).toBeVisible();
            }
            await expect(
              page.locator("[data-segmented]").first(),
            ).toBeAttached();
            if (stretched) {
              await stretchLabels(page);
            }
            expect(await segmentProblems(page)).toEqual([]);
          });
        }
      }
    });
  }
});
