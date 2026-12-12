import { expect, test } from "@playwright/test";
import { openFilters, pick, picker } from "./option-select.ts";

// COMP SCI 252 / E C E 252, cross-listed, so its heading has two chips and
// a title that wraps on a phone. In the e2e fixture (e2e/fixture/).
const computerEngineering =
  "/courses/ixjw/introduction-to-computer-engineering";
const algorithms = "/courses/gxsj/introduction-to-algorithms";
const bonner = "/instructors/wupnv/gage-bonner";

test.describe("course above the fold", { tag: "@journey:course" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["390x844", 390, 844],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`the name, GPA and whole grade chart fit the first ${name} screen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(computerEngineering);
      for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.locator(".course-heading .gpa"),
        page.locator("#grade-chart"),
      ]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
          height,
        );
      }
    });
  }
});

// PSYCH 202 has both Labs course tags in the fixture: UW's enrollment rank
// and the Guide's designations.
const psychology = "/courses/ngri/introduction-to-psychology";

test.describe(
  "course above the fold with Labs tags",
  { tag: "@journey:course" },
  () => {
    for (const [name, width, height] of [
      ["375x812", 375, 812],
      ["1366x768", 1366, 768],
    ] as const) {
      test(`the tags leave the GPA and grade chart where they are at ${name}`, async ({
        browser,
        baseURL,
      }) => {
        async function tops(
          flags: string,
        ): Promise<{ gpa: number; chart: number; tag: number }> {
          const context = await browser.newContext({
            viewport: { width, height },
          });
          if (flags !== "") {
            await context.addCookies([
              { name: "mg_labs", value: flags, url: baseURL ?? "" },
            ]);
          }
          const page = await context.newPage();
          await page.goto(psychology);
          // Each top is measured from the course heading's top: any Labs
          // flag adds the site's "experiments on" bar above the page, which
          // isn't these tags'. From the heading, the click's scroll doesn't
          // matter either.
          const top = async (selector: string): Promise<number> =>
            page
              .locator(selector)
              .first()
              .evaluate(
                (el) =>
                  el.getBoundingClientRect().top -
                  (document
                    .querySelector(".course-heading")
                    ?.getBoundingClientRect().top ?? 0),
              );
          const gpa = await top(".course-heading .gpa");
          const chart = await top("#grade-chart");
          let tag = -1;
          if (flags !== "") {
            // Opening the rank's note moves nothing above it either.
            const summary = page.locator("[data-enrollment-rank] > summary");
            tag = await top("[data-enrollment-rank] > summary");
            await summary.click();
            await expect(
              page.locator("[data-enrollment-rank] .course-tag-source"),
            ).toBeVisible();
            expect(await top(".course-heading .gpa")).toBe(gpa);
            expect(await top("#grade-chart")).toBe(chart);
          }
          await context.close();
          return { gpa, chart, tag };
        }

        const off = await tops("");
        const on = await tops("enrollment-rank_catalog-tags");
        expect(off.gpa).toBeGreaterThan(0);
        expect(off.chart).toBeGreaterThan(off.gpa);
        expect(Math.abs(on.gpa - off.gpa)).toBeLessThanOrEqual(4);
        expect(Math.abs(on.chart - off.chart)).toBeLessThanOrEqual(4);
        // Nothing new above the GPA or the chart: the tags come after it.
        expect(on.tag).toBeGreaterThan(on.chart);
      });
    }
  },
);

test.describe("subject above the fold", { tag: "@journey:course" }, () => {
  test("the name, GPA and whole grade chart fit a phone's first screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/subjects/266/computer-sciences");
    for (const locator of [
      page.getByRole("heading", { level: 1 }),
      page.locator(".subject-page .gpa"),
      page.locator("#grade-chart"),
    ]) {
      const box = await locator.boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        812,
      );
    }
  });
});

test.describe("instructor above the fold", { tag: "@journey:course" }, () => {
  test("the name and first course taught fit a phone's first screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(bonner);
    await expect(page.locator("#grade-chart")).toHaveCount(0);
    await expect(page.locator(".stat-badge")).toHaveCount(0);
    for (const locator of [
      page.getByRole("heading", { level: 1 }),
      page.locator(".course-card").first(),
    ]) {
      const box = await locator.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        812,
      );
    }
  });
});

test.describe("course filter sheet", { tag: "@journey:course" }, () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, "The sheet is the phone layout.");
  });

  test("Filters opens the pickers, Back closes them, a pick loads", async ({
    page,
  }) => {
    await page.goto(algorithms);
    const sheet = page.getByRole("dialog", { name: "Filters" });
    const semesters = picker(page, "Semesters");
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Semester" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Instructor" }),
    ).toBeVisible();

    // One Back closes the sheet and stays on the page.
    await openFilters(page);
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(algorithms);

    // The close button too.
    await openFilters(page);
    await page.getByRole("button", { name: "Close filters" }).click();
    await expect(sheet).toBeHidden();

    // A pick loads the selection, shown right in the filter strip.
    await pick(semesters, "Fall 2024");
    await expect(page).toHaveURL(/termCode=1252/);
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Fall 2024" })).toBeVisible();
    await expect(page.locator(".chart-card h2").first()).toHaveText(
      "Whole course vs. Fall 2024",
    );

    // The pick took the sheet's history entry: one Back is the course.
    await page.goBack();
    await expect(page).toHaveURL(algorithms);
    await expect(sheet).toBeHidden();
    await expect(semesters).toHaveValue("All semesters");
  });

  test("without JavaScript the filters are a plain form on the page", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 812 },
    });
    const page = await context.newPage();
    await page.goto(algorithms);
    await expect(page.getByRole("button", { name: "Semester" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Instructor" })).toBeHidden();
    const semesters = page.getByRole("combobox", { name: "Semesters" });
    await expect(semesters).toBeVisible();
    await semesters.selectOption({ label: "Fall 2024" });
    await page.getByRole("button", { name: "Show" }).click();
    await expect(page).toHaveURL(/termCode=1252/);
    await context.close();
  });
});
