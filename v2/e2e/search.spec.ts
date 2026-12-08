import { expect, test } from "@playwright/test";

test.describe("search", { tag: "@journey:search" }, () => {
  test("suggests courses as you type and opens one", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("combobox");
    await box.fill("algorithms");
    const suggestion = page.getByRole("option").first();
    await expect(suggestion).toBeVisible();
    await suggestion.click();
    await expect(page).toHaveURL(/\/courses\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("searching lists course cards with a count and keeps the query in the URL", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("combobox").fill("calculus");
    await page.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/search\?query=calculus/);
    await expect(page.getByText(/\d\+? courses/)).toBeVisible();
    const first = page.locator(".course-card").first();
    await expect(first).toBeVisible();
    await first.getByRole("link").click();
    await expect(page).toHaveURL(/\/courses\//);
  });

  test("sorting and paging stay in the URL", async ({ page }) => {
    await page.goto("/search?query=chemistry&sort=number&order=asc");
    await expect(page.locator(".course-card").first()).toBeVisible();
    await page.getByRole("link", { name: "Page 2", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
  });
});
