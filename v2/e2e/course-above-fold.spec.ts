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

test.describe(
  "course above the fold with Labs on",
  { tag: "@journey:course" },
  () => {
    // Nothing new goes between the title and the GPA (owner, 2026-12-11):
    // the prerequisites link sits below the first screen's title, GPA and
    // grade chart, so turning it on moves none of them.
    test("the prerequisites link moves nothing on the first screen", async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      // The rollout bar, as on madgrades.com's new variant, holds the
      // "experiments on" pill, so a flag adds no bar of its own.
      const psych403 = "/courses/nzbq/psychology-of-personality?rollout=1";
      const tops = async () =>
        Promise.all(
          [
            page.getByRole("heading", { level: 1 }),
            page.locator(".course-heading .gpa"),
            page.locator("#grade-chart"),
          ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
        );
      await page.goto(psych403);
      await expect(page.locator("[data-prerequisites-link]")).toHaveCount(0);
      const off = await tops();
      await page
        .context()
        .addCookies([
          { name: "mg_labs", value: "prerequisites", url: baseURL ?? "" },
        ]);
      await page.goto(psych403);
      await expect(page.locator("[data-prerequisites-link]")).toHaveCount(1);
      const on = await tops();
      on.forEach((y, index) => {
        expect(Math.abs(y - (off[index] ?? 0))).toBeLessThanOrEqual(4);
      });
    });
  },
);

test("Where to start leaves the subject's course list where it was", async ({
  page,
  baseURL,
}) => {
  // Labs features sit below the core content (owner, 2026-12-11).
  await page.setViewportSize({ width: 375, height: 812 });
  const math = "/subjects/600?rollout=1";
  const coursesTop = async () =>
    (await page.locator("#courses h2").first().boundingBox())?.y ?? -1;
  await page.goto(math);
  await expect(page.locator("[data-where-to-start]")).toHaveCount(0);
  const off = await coursesTop();
  await page
    .context()
    .addCookies([
      { name: "mg_labs", value: "where-to-start", url: baseURL ?? "" },
    ]);
  await page.goto(math);
  await expect(page.locator("[data-where-to-start]")).toHaveCount(1);
  expect(Math.abs((await coursesTop()) - off)).toBeLessThanOrEqual(4);
});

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
