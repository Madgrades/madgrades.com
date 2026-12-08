import { expect, test } from "@playwright/test";

test.describe("explore", { tag: "@journey:explore" }, () => {
  test("lists courses, sorts by a column and pages", async ({ page }) => {
    await page.goto("/explore/courses");
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(15);
    await page.getByRole("link", { name: /Avg\. GPA/ }).click();
    await expect(page).toHaveURL(/sort=gpa/);
    await expect(
      page.getByText("Some entries are omitted due to small class sizes."),
    ).toBeVisible();
    await expect(
      page.getByText(
        /^Totals count every term since Fall \d{4}, summers included\.$/,
      ),
    ).toBeVisible();
    await page.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL(/page=2/);
  });

  test("switches between courses, instructors and subjects", async ({
    page,
  }) => {
    for (const path of [
      "/explore",
      "/explore/instructors",
      "/explore/subjects",
    ]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("tbody tr").first()).toBeVisible();
    }
  });

  test("keeps the minimum filters from the URL", async ({ page }) => {
    await page.goto("/explore/courses?min_count_avg=200&min_gpa_total=40000");
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });

  test("loads a course when its link is pressed, not when hovered", async ({
    page,
  }) => {
    await page.goto("/explore/courses");
    const link = page.locator('tbody a[href^="/courses/"]').first();
    const href = await link.getAttribute("href");
    const loads: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith(href ?? "-")) {
        loads.push(request.headers()["sec-purpose"] ?? "click");
      }
    });
    await link.hover();
    await page.waitForTimeout(300);
    expect(loads).toEqual([]);
    await page.mouse.down();
    // Playwright's DevTools session turns prerendering off, so Chromium
    // falls back to the rule's prefetch.
    await expect.poll(() => loads).toEqual(["prefetch"]);
    await page.mouse.up();
    await expect(page).toHaveURL(new RegExp(`${href ?? "-"}$`));
  });
});
