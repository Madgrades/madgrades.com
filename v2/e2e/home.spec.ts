import { expect, test } from "@playwright/test";

// The home page says what Madgrades is and offers its ways in on the first
// screen, with the big search box still the hero.
test.describe("home", { tag: "@journey:home" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`the headline, search, examples and quick links fit the first ${name} screen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.getByRole("combobox"),
        page.getByRole("link", { name: "COMP SCI 300" }),
        page.getByRole("link", { name: /Ask your AI assistant/ }),
      ]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
          height,
        );
      }
    });
  }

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
