import { expect, test } from "@playwright/test";

test.describe("home", { tag: "@journey:home" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["390x844", 390, 844],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`above-the-fold hero fits cleanly on ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");

      for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.getByRole("combobox"),
        page.getByRole("link", { name: "COMP SCI 300" }),
        page.getByRole("link", { name: "CHEM 103" }),
      ]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
          height,
        );
        expect((box?.x ?? 0) + (box?.width ?? Infinity)).toBeLessThanOrEqual(
          width,
        );
      }

      if (width < 768) {
        const offeredBox = await page
          .locator(".offered-next-term")
          .boundingBox();
        expect(offeredBox).not.toBeNull();
        expect(offeredBox?.y ?? 0).toBeGreaterThanOrEqual(height - 1);

        const subjectsBox = await page
          .locator(".popular-subjects")
          .boundingBox();
        expect(subjectsBox).not.toBeNull();
        expect(subjectsBox?.y ?? 0).toBeGreaterThanOrEqual(height - 1);
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(overflow).toBeLessThanOrEqual(width);
    });
  }

  test("popular subjects show grade sparklines without GPA numbers", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator(".popular-subjects");
    await expect(
      section.getByRole("heading", { name: "Browse by subject" }),
    ).toBeVisible();
    const cards = section.locator(".row");
    await expect(cards.first()).toBeVisible();
    await expect(cards.first().locator(".grade-spark")).toBeVisible();
    await expect(section).not.toContainText(/\b[0-4]\.\d\d\b/);
  });

  test("tapping a Try chip fills the live search box in place", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "PSYCH 202", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("combobox")).toHaveValue("PSYCH 202");
    await expect(page.locator(".search-box-results")).toBeVisible();
  });

  test("hero search dropdown stays anchored to the input and inside a 1024px viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/");
    const input = page.getByRole("combobox");
    await input.click();
    await expect(page.locator(".search-box-results")).toBeHidden();
    await input.fill("math");
    const results = page.locator(".search-box-results");
    await expect(results).toBeVisible();
    const inputBox = await input.boundingBox();
    const resultsBox = await results.boundingBox();
    expect(inputBox).not.toBeNull();
    expect(resultsBox).not.toBeNull();
    expect(resultsBox?.x ?? -1).toBeGreaterThanOrEqual((inputBox?.x ?? 0) - 1);
    expect((resultsBox?.x ?? 0) + (resultsBox?.width ?? Infinity)).toBeLessThanOrEqual(
      1024,
    );
  });

  test("offered in next term lists subjects linking into search filtered to that term", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator(".offered-next-term");
    await expect(
      section.getByRole("heading", { name: /^Offered in / }),
    ).toBeVisible();
    const firstChip = section.locator(".chip").first();
    await expect(firstChip).toBeVisible();
    await expect(firstChip).toHaveAttribute(
      "href",
      /\/search\?subjects=\d+&term=\d+/,
    );
    await expect(section).not.toContainText(/\b[0-4]\.\d\d\b/);
  });
  test("student projects render cleanly without category filter pills", async ({
    page,
  }) => {
    await page.goto("/");
    const projects = page.locator(".student-projects");
    await expect(projects.locator(".sp-pill")).toHaveCount(0);
    await expect(
      projects.getByRole("link", { name: /MadEnroll/ }),
    ).toBeVisible();
    await expect(
      projects.getByRole("link", { name: /MadHousing/ }),
    ).toBeVisible();
  });

  test("focused mobile hero search keeps Try row aligned with horizontal gutter", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    await page.goto("/");
    const input = page.getByRole("combobox");
    await input.click();
    await expect(page.locator(".search-box-hero.is-focused")).toBeVisible();
    const tryRow = page.locator(".search-box-hero.is-focused .search-box-try");
    await expect(tryRow).toBeVisible();
    const labelBox = await tryRow.locator(".search-box-try-label").boundingBox();
    expect(labelBox).not.toBeNull();
    expect(labelBox?.x ?? 0).toBeGreaterThanOrEqual(12);
  });

  test("tapping the mobile header search icon focuses the search input synchronously", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    await page.goto("/courses/gxsj/introduction-to-algorithms");
    await page.locator("[data-open-search]").click();
    const dialog = page.locator("dialog[data-search-view][open]");
    await expect(dialog).toBeVisible();
    const isActive = await page.evaluate(() => {
      const input = document.querySelector(
        'dialog[data-search-view][open] input[name="query"]',
      );
      return input !== null && document.activeElement === input;
    });
    expect(isActive).toBe(true);
  });
});
