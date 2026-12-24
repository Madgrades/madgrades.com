import { expect, test } from "@playwright/test";

// The warm paper look (`warm-theme`) sets its colors with selectors that
// outrank the site's print and forced-colors ones, so each is checked here
// with the look on.
test.describe("warm theme", { tag: "@journey:flags" }, () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([
      { name: "mg_labs", value: "warm-theme", url: baseURL ?? "" },
    ]);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`prints black on white from ${theme} mode`, async ({ page }) => {
      await page.addInitScript((value) => {
        localStorage.setItem("madgrades-theme", value);
      }, theme);
      await page.goto("/courses/gxsj");
      await expect(page.locator("html")).toHaveAttribute("data-look", "warm");
      await page.emulateMedia({ media: "print" });
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)",
      );
      await expect(page.locator("body")).toHaveCSS("color", "rgb(0, 0, 0)");
      await expect(page.locator("h1")).toHaveCSS("color", "rgb(0, 0, 0)");
    });

    test(`uses the system's colors for chart marks in ${theme} forced colors`, async ({
      page,
    }) => {
      await page.addInitScript((value) => {
        localStorage.setItem("madgrades-theme", value);
      }, theme);
      await page.emulateMedia({ forcedColors: "active", colorScheme: theme });
      await page.goto("/courses/gxsj?compareWith=gmup");
      const tokens = await page.evaluate(() => {
        const style = getComputedStyle(document.documentElement);
        return ["--color-chart-bar", "--color-chart-grid"].map((name) =>
          style.getPropertyValue(name).trim(),
        );
      });
      expect(tokens).toEqual(["CanvasText", "GrayText"]);
    });

    test(`folds the page corner in the page's own color in ${theme} mode`, async ({
      page,
    }) => {
      await page.addInitScript((value) => {
        localStorage.setItem("madgrades-theme", value);
      }, theme);
      await page.goto("/about");
      const fold = page.locator(".page-corner polygon + polygon");
      await expect(fold).toBeAttached();
      const paper = await page
        .locator("body")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
      await expect(fold).toHaveCSS("fill", paper);
    });
  }
});
