import { expect, test } from "@playwright/test";

// The home page's first screen says what Madgrades is around the big search
// box, with See more down to the quick links (search, explore, AI).
test.describe("home", { tag: "@journey:home" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["390x844", 390, 844],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`the headline, search, examples and See more fit the first ${name} screen, the quick links follow`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.getByRole("combobox"),
        page.getByRole("link", { name: "COMP SCI 300" }),
        page.getByRole("link", { name: "See more" }),
      ]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
          height,
        );
      }
      const quick = await page
        .getByRole("link", { name: /Ask your AI assistant/ })
        .boundingBox();
      expect(quick?.y ?? 0).toBeGreaterThanOrEqual(height);
    });
  }

  test("See more brings the quick links into view", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.getByRole("link", { name: "See more" }).click();
    await expect(page).toHaveURL(/#more$/);
    await expect(
      page.getByRole("link", { name: /Search any course or instructor/ }),
    ).toBeInViewport();
  });

  test("an example search runs on tap", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "PSYCH 202" }).click();
    await expect(page).toHaveURL(/\/search\?query=PSYCH%20202$/);
  });

  test("the quick links open search, explore and the AI page", async ({
    page,
  }) => {
    await page.goto("/");
    for (const [name, url] of [
      [/Search any course or instructor/, /\/search$/],
      [/Explore subjects and courses/, /\/explore$/],
      [/Ask your AI assistant/, /\/ai$/],
    ] as const) {
      await page.getByRole("link", { name }).click();
      await expect(page).toHaveURL(url);
      await page.goBack();
    }
  });
});
