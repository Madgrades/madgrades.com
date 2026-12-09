import { expect, test } from "@playwright/test";

// The switcher is plain links, so every test here runs without JavaScript.
test.describe("language", { tag: "@journey:language" }, () => {
  test.use({ javaScriptEnabled: false, locale: "en-US" });

  test("switches to Chinese and back on the same page", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "the phone menu test covers it");
    await page.goto("/search?query=calculus");
    const footer = page.locator("footer");
    await footer.getByRole("link", { name: "简体中文" }).click();
    await expect(page).toHaveURL(/\/search\?query=calculus$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(
      page.getByRole("navigation", { name: "主导航" }).getByRole("link", {
        name: "课程",
      }),
    ).toBeVisible();
    await footer.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/search\?query=calculus$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("switches from the phone menu", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "the menu is for phones");
    await page.goto("/subjects");
    await page.getByLabel("Menu").click();
    await page
      .locator("header")
      .getByRole("link", { name: "简体中文" })
      .click();
    await expect(page).toHaveURL(/\/subjects$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  });

  test.describe("a Chinese browser", () => {
    test.use({ locale: "zh-CN" });

    test("gets Chinese without picking it", async ({ page }) => {
      await page.goto("/about");
      await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "关于 Madgrades",
      );
    });
  });
});
