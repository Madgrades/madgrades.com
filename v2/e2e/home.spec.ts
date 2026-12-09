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
      ]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
          height,
        );
      }

      if (width >= 900) {
        const preview = await page.locator(".featured-course").boundingBox();
        expect(preview).not.toBeNull();
        expect(
          (preview?.y ?? 0) + (preview?.height ?? Infinity),
        ).toBeLessThanOrEqual(height);
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(overflow).toBeLessThanOrEqual(width);
    });
  }

  test("featured course tabs switch the active distribution without leaving the page", async ({
    page,
  }) => {
    await page.goto("/");
    const tabs = page.locator(".featured-course .fc-tab");
    const count = await tabs.count();
    expect(count).toBeGreaterThan(1);

    const firstHref = await page
      .locator(".featured-course .fc-panel:visible .fc-more")
      .getAttribute("href");
    await tabs.nth(1).click();
    const secondHref = await page
      .locator(".featured-course .fc-panel:visible .fc-more")
      .getAttribute("href");
    expect(secondHref).not.toBe(firstHref);
  });

  test("popular subjects show grade sparklines without GPA numbers", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator(".popular-subjects");
    await expect(
      section.getByRole("heading", { name: "Browse by subject" }),
    ).toBeVisible();
    const cards = section.locator(".subject-card");
    await expect(cards.first()).toBeVisible();
    await expect(cards.first().locator(".grade-spark")).toBeVisible();
    await expect(section).not.toContainText(/\b[0-4]\.\d\d\b/);
  });

  test("an example search runs on tap", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "PSYCH 202", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?query=PSYCH%20202$/);
  });

  test("the utility strip links open explore, AI, and about", async ({
    page,
  }) => {
    await page.goto("/");
    for (const [name, url] of [
      [/Explore the catalog/, /\/explore$/],
      [/Ask an AI assistant/, /\/ai$/],
      [/About and open data/, /\/about$/],
    ] as const) {
      await page.getByRole("link", { name }).click();
      await expect(page).toHaveURL(url);
      await page.goBack();
    }
  });

  test("student project category pills filter visible cards", async ({
    page,
  }) => {
    await page.goto("/");
    const projects = page.locator(".student-projects");
    await projects.locator(".sp-pill-alerts").click();
    await expect(
      projects.getByRole("link", { name: /MadEnroll/ }),
    ).toBeVisible();
    await expect(
      projects.getByRole("link", { name: /MadHousing/ }),
    ).toBeHidden();
    await projects.locator(".sp-pill-all").click();
    await expect(
      projects.getByRole("link", { name: /MadHousing/ }),
    ).toBeVisible();
  });
});
