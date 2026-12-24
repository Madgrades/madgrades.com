import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { busyRenderHeader } from "../src/site/overload/busy-pages.ts";

// The page a visitor gets when the server is over its limit
// (src/site/overload/), asked for as the server asks for it at startup.
test.describe("busy page @journey:home", () => {
  test.beforeEach(async ({ page }) => {
    await page.setExtraHTTPHeaders({ [busyRenderHeader]: "1" });
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`fits the screen and is accessible in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      const response = await page.goto("/busy");
      expect(response?.status()).toBe(503);
      await expect(
        page.getByRole("heading", { name: "Madgrades is busy" }),
      ).toBeVisible();
      await expect(page.getByRole("link", { name: "Try again" })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
  }

  test("tries again by itself, then leaves the button; Back still works", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/robots.txt");
    let loads = 0;
    page.on("load", () => loads++);
    await page.goto("/busy");
    for (const tries of [1, 2, 3]) {
      await expect.poll(() => loads).toBe(tries);
      await expect(page.getByRole("status")).toContainText("We'll try again");
      await page.clock.runFor(121_000);
    }
    await expect.poll(() => loads).toBe(4);
    await expect(page.getByRole("status")).toContainText("in a minute");
    await page.clock.runFor(300_000);
    expect(loads).toBe(4);
    await page.goBack();
    await expect(page).toHaveURL(/robots\.txt$/);
  });

  test.describe("in a Spanish browser", () => {
    test.use({ locale: "es-MX" });
    test("is in Spanish", async ({ page }) => {
      await page.goto("/busy");
      await expect(page.getByRole("heading")).toHaveText(
        "Madgrades está saturado",
      );
    });
  });
});

test("the busy page's address goes home @journey:home", async ({ page }) => {
  await page.goto("/busy");
  await expect(page).toHaveURL(/\/$/);
});
