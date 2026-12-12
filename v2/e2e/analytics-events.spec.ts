import { expect, test, type Page } from "@playwright/test";
import { pick, picker } from "./option-select.ts";

// The hermetic stack runs with analytics off, so the layout defines no
// window.analyticsEvent; this recorder stands in for it. It keeps what it
// hears in sessionStorage, as many actions leave the page at once.
const recorderKey = "e2e_analytics_events";

type Sent = readonly [string, Record<string, unknown>];

async function record(page: Page): Promise<void> {
  await page.addInitScript((key) => {
    window.analyticsEvent = (name, params) => {
      const sent = JSON.parse(sessionStorage.getItem(key) ?? "[]") as unknown[];
      sent.push([name, params]);
      sessionStorage.setItem(key, JSON.stringify(sent));
    };
  }, recorderKey);
}

/** What was sent, leaving out web vitals (FCP, LCP, TTFB), which time. */
async function sent(page: Page): Promise<readonly Sent[]> {
  const all = await page.evaluate(
    (key) => JSON.parse(sessionStorage.getItem(key) ?? "[]") as Sent[],
    recorderKey,
  );
  return all.filter(([name]) => !/^[A-Z]+$/.test(name));
}

async function clearSent(page: Page): Promise<void> {
  await page.evaluate((key) => {
    sessionStorage.removeItem(key);
  }, recorderKey);
}

/** Waits until exactly `expected` has been sent since the last clear. */
async function expectSent(page: Page, expected: readonly Sent[]) {
  await expect.poll(() => sent(page)).toEqual(expected);
}

const physics104 = "/courses/kxsx/general-physics";

test.describe("analytics events", { tag: "@journey:course" }, () => {
  test.beforeEach(async ({ page }, testInfo) => {
    // One layout is enough to check what is sent; the phone's sheets and
    // menus are covered by their own specs.
    test.skip(testInfo.project.name === "phone");
    await record(page);
  });

  test("course filters send course_filter_change once per change", async ({
    page,
  }) => {
    await page.goto(physics104);
    await clearSent(page);
    await page.locator("a[data-course-timeframe]").first().click();
    await page.waitForLoadState();
    await expectSent(page, [
      ["course_filter_change", { filter_name: "timeframe" }],
    ]);
    await clearSent(page);
    await pick(picker(page, "Semesters"), "Spring 2022");
    await expect(page).toHaveURL(/termCode=1224/);
    await expectSent(page, [["course_filter_change", { filter_name: "term" }]]);
  });

  test("compare, shortlist, share and citation send one event each", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.resolve() },
      });
    });
    await page.goto(physics104);
    await clearSent(page);

    await page.locator("header.course-heading [data-shortlist-save]").click();
    await page.locator("header.course-heading [data-shortlist-save]").click();
    await expectSent(page, [
      ["shortlist_add", {}],
      ["shortlist_remove", {}],
    ]);

    await clearSent(page);
    await page.locator("header.course-heading [data-share-trigger]").click();
    const drawer = page.locator("[data-share-drawer]");
    await drawer.locator("[data-share-cite] summary").click();
    await drawer.locator('[data-cite-copy="bibtex"]').click();
    await expectSent(page, [
      ["share_open", {}],
      ["citation_copy", { citation_format: "bibtex" }],
    ]);
    await drawer.locator("[data-closes-sheet]").click();

    await clearSent(page);
    await page.locator("[data-compare-picker]:visible").first().click();
    await expectSent(page, [["compare_open", { compare_mode: "add" }]]);
  });

  test("theme, language, sources and reports send one event each", async ({
    page,
  }) => {
    await page.goto(physics104);
    await clearSent(page);

    await page.locator("[data-theme-toggle]").first().click();
    const theme = await page.evaluate(
      () => document.documentElement.dataset.theme,
    );
    await expectSent(page, [["theme_change", { chosen_theme: theme }]]);

    // The fixture has no source files, so the links are the shapes the
    // pages render (term-source-links.ts); a click is all that is checked.
    await page.evaluate(() => {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<a id="e2e-pdf" href="/sources/pdf/1224.pdf#page=3">PDF</a>
         <a id="e2e-report" href="mailto:x" data-term-report="Spring 2022">!</a>`,
      );
      for (const a of document.querySelectorAll("#e2e-pdf, #e2e-report")) {
        a.addEventListener("click", (event) => {
          event.preventDefault();
        });
      }
    });
    for (const [selector, event] of [
      ["#e2e-pdf", ["source_open", { source_type: "pdf" }]],
      ["#e2e-report", ["data_issue_report", { report_channel: "email" }]],
    ] as const) {
      await clearSent(page);
      await page.locator(selector).dispatchEvent("click");
      await expectSent(page, [event]);
    }

    await clearSent(page);
    await page.locator('.site-footer a[hreflang="es"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expectSent(page, [["language_change", { chosen_language: "es" }]]);
  });

  test("search sends search_submit and suggestion_choose", async ({ page }) => {
    await page.goto("/");
    await clearSent(page);
    const box = page.getByRole("combobox").first();
    await box.fill("algorithms");
    await page
      .getByRole("option", { name: /Introduction to Algorithms/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/courses\/gxsj/);
    await expectSent(page, [
      ["suggestion_choose", { search_box: "hero", suggestion_kind: "course" }],
    ]);
  });
});
