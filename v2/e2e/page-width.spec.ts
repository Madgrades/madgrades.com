import { expect, test } from "@playwright/test";

// No page may scroll sideways on a phone. A chart label or a tooltip that
// runs a few pixels past the screen makes the whole page slide, so every
// kind of page is checked at the narrowest common phone widths. The courses
// and instructor are in the e2e fixture (e2e/fixture/).
const pages = [
  "/",
  // Introduction to Algorithms, cross-listed, with a long GPA history.
  "/courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a",
  "/courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a?termCode=1252",
  // Elementary Matrix and Linear Algebra, cross-listed in MATH and COMP SCI.
  "/courses/d7d1cfd4-742a-30c0-997e-00a3ce4c6086",
  // Side-by-side comparison of two courses.
  "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  // Special Topics: Social Perspectives in Environmental Studies, a long title.
  "/courses/135eab6d-cc64-336a-ab6f-91922945f14e",
  "/instructors/0005703142",
  // Jeff Henriques, 39 terms in the teaching timeline grid.
  "/instructors/kvme/jeff-henriques",
  "/subjects/266/computer-sciences",
  "/subjects",
  "/instructors",
  "/instructors?letter=Z",
  "/terms",
  "/terms/spring-2026",
  "/terms/fall-2026",
  "/search",
  "/search?query=calculus",
  "/shortlist?courses=gxsj,gmup,kxsx",
  "/about",
  "/ai",
];

// Spanish has the longest labels and Chinese headlines have no spaces to
// break at, so both are also checked at 320 px, the narrowest phone.
const widthsByLocale = {
  "en-US": [360, 390],
  "zh-CN": [320, 360, 390],
  es: [320, 360],
} as const;

test.describe("page width", { tag: "@journey:page-width" }, () => {
  for (const [locale, widths] of Object.entries(widthsByLocale)) {
    for (const width of widths) {
      test.describe(`${locale} at ${String(width)} px`, () => {
        test.use({ locale, viewport: { width, height: 800 } });

        for (const path of pages) {
          test(`${path} does not scroll sideways`, async ({ page }, info) => {
            test.skip(info.project.name !== "phone", "phone widths only");
            const response = await page.goto(path);
            expect(response?.status()).toBe(200);
            // A phone widens its layout viewport to fit what overflows, so
            // compare with the width asked for, not innerWidth.
            const scrollWidth = await page.evaluate(
              () => document.documentElement.scrollWidth,
            );
            expect(scrollWidth).toBeLessThanOrEqual(width);
          });
        }

        test("long instructor timeline scrolls inside its own container", async ({
          page,
        }, info) => {
          test.skip(info.project.name !== "phone", "phone widths only");
          const response = await page.goto("/instructors/kvme/jeff-henriques");
          expect(response?.status()).toBe(200);
          const scrollRegion = page.locator(".timeline-scroll");
          await expect(scrollRegion).toBeVisible();
          const metrics = await scrollRegion.evaluate((el) => {
            el.scrollLeft = 200;
            return {
              clientWidth: el.clientWidth,
              scrollWidth: el.scrollWidth,
              scrollLeft: el.scrollLeft,
              docScrollWidth: document.documentElement.scrollWidth,
            };
          });
          expect(metrics.docScrollWidth).toBeLessThanOrEqual(width);
          expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
          expect(metrics.scrollLeft).toBeGreaterThan(0);
        });

        test("2-series comparison chart table scrolls inside its card", async ({
          page,
        }, info) => {
          test.skip(info.project.name !== "phone", "phone widths only");
          const response = await page.goto(
            "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
          );
          expect(response?.status()).toBe(200);
          const card = page.locator(".main > .chart-card").first();
          await card.locator('[data-chart-view="table"]').click();
          const tableWrap = card.locator("figure > .visually-hidden").first();
          await expect(tableWrap).toBeVisible();
          const metrics = await tableWrap.evaluate((el) => ({
            docScrollWidth: document.documentElement.scrollWidth,
            clientWidth: el.clientWidth,
            scrollWidth: el.scrollWidth,
          }));
          expect(metrics.docScrollWidth).toBeLessThanOrEqual(width);
          expect(metrics.clientWidth).toBeLessThanOrEqual(width);
        });
      });
    }
  }
});

// A reader who doubles their text size still gets a page that fits: labels
// wrap instead of pushing it sideways (WCAG 1.4.4).
test.describe(
  "page width with 200% text",
  { tag: "@journey:page-width" },
  () => {
    test.use({ viewport: { width: 375, height: 800 } });

    for (const path of pages) {
      test(`${path} does not scroll sideways`, async ({ page }, info) => {
        test.skip(info.project.name !== "phone", "phone widths only");
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await page.addStyleTag({ content: "html { font-size: 200%; }" });
        const scrollWidth = await page.evaluate(
          () => document.documentElement.scrollWidth,
        );
        expect(scrollWidth).toBeLessThanOrEqual(375);
      });
    }
  },
);

// Names have broken in the middle of a word where a column was too narrow, on
// tablets most of all, without the page growing any wider.
test.describe("whole words", { tag: "@journey:page-width" }, () => {
  for (const width of [375, 768, 900, 1024]) {
    for (const path of pages) {
      test(`${path} keeps words whole at ${String(width)} px`, async ({
        page,
      }, info) => {
        test.skip(info.project.name !== "desktop", "one browser is enough");
        await page.setViewportSize({ width, height: 900 });
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        const broken = await page.evaluate(() => {
          const found = new Set<string>();
          const texts = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
          );
          while (texts.nextNode()) {
            const node = texts.currentNode as Text;
            const parent = node.parentElement;
            if (
              parent === null ||
              !parent.checkVisibility() ||
              parent.closest(".visually-hidden, script, style, math") !== null
            ) {
              continue;
            }
            for (const word of node.data.matchAll(/[\p{L}\p{N}]+/gu)) {
              const range = document.createRange();
              range.setStart(node, word.index);
              range.setEnd(node, word.index + word[0].length);
              const lines = new Set(
                [...range.getClientRects()].map((r) => Math.round(r.top)),
              );
              if (lines.size > 1) {
                found.add(word[0]);
              }
            }
          }
          return [...found];
        });
        expect(broken).toEqual([]);
      });
    }
  }
});

// Between the phone layout and a wide desktop, the header's links and the
// footer's settings once ran past the window (#745). Tablet widths, in
// English and in Spanish, which has the longest labels.
const tabletWidths = [768, 900, 1024, 1105] as const;
const tabletPages = [
  "/",
  "/courses/ixjw/introduction-to-computer-engineering",
  "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  "/search?query=calculus",
  "/about",
];

test.describe("page width on tablets", { tag: "@journey:page-width" }, () => {
  for (const locale of ["en-US", "es"]) {
    test.describe(locale, () => {
      test.use({ locale });

      test("no page scrolls sideways", async ({ page }, info) => {
        test.skip(info.project.name !== "desktop", "desktop browser only");
        for (const width of tabletWidths) {
          await page.setViewportSize({ width, height: 800 });
          for (const path of tabletPages) {
            const response = await page.goto(path);
            expect(response?.status(), path).toBe(200);
            const scrollWidth = await page.evaluate(
              () => document.documentElement.scrollWidth,
            );
            expect(
              scrollWidth,
              `${path} at ${String(width)}px`,
            ).toBeLessThanOrEqual(width);
          }
        }
      });
    });
  }

  test("the menu opens the links the bar has no room for", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop browser only");
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto("/about");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Subjects" })).toBeHidden();
    await expect(page.locator("header .search-view")).toBeVisible();
    await page.locator("header summary.menu-button").click();
    await expect(nav.getByRole("link", { name: "Subjects" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Semesters" })).toBeVisible();
  });
});

test.describe(
  "instructor timeline sticky column",
  { tag: "@journey:page-width" },
  () => {
    test("sticky course column stays flush with the scroll edge when scrolled", async ({
      page,
    }) => {
      const response = await page.goto("/instructors/kvme/jeff-henriques");
      expect(response?.status()).toBe(200);
      const scrollRegion = page.locator(".timeline-scroll");
      await expect(scrollRegion).toBeVisible();
      const metrics = await scrollRegion.evaluate((el) => {
        el.scrollLeft = el.scrollWidth;
        const scrollRect = el.getBoundingClientRect();
        const cornerRect = el
          .querySelector(".course-col.corner")
          ?.getBoundingClientRect();
        const rowRect = el
          .querySelector("tbody .course-col")
          ?.getBoundingClientRect();
        return {
          scrollLeft: el.scrollLeft,
          scrollLeftEdge: scrollRect.left,
          cornerLeft: cornerRect?.left ?? -1,
          rowLeft: rowRect?.left ?? -1,
        };
      });
      expect(metrics.scrollLeft).toBeGreaterThan(0);
      expect(metrics.cornerLeft).toBeCloseTo(metrics.scrollLeftEdge, 0);
      expect(metrics.rowLeft).toBeCloseTo(metrics.scrollLeftEdge, 0);
    });
  },
);
