import { expect, test } from "@playwright/test";

test.describe("search", { tag: "@journey:search" }, () => {
  test("suggests courses as you type and opens one", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("combobox");
    await box.fill("algorithms");
    const suggestion = page.getByRole("option").first();
    await expect(suggestion).toBeVisible();
    await suggestion.click();
    await expect(page).toHaveURL(/\/courses\/[a-z]{4,5}\/[a-z0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("searching lists course cards with a count and keeps the query in the URL", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("combobox").fill("introduction");
    await page.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/search\?query=introduction/);
    await expect(page.getByText(/^[\d,]+ courses$/)).toBeVisible();
    await expect(page.locator(".course-card")).toHaveCount(25);
    // The whole card opens the course, not just its title, as on v1.
    const first = page.locator(".course-card").first();
    const box = await first.boundingBox();
    if (box === null) {
      throw new Error("The first card has no box.");
    }
    await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
    await expect(page).toHaveURL(/\/courses\//);
  });

  test("sorting and paging stay in the URL", async ({ page }) => {
    await page.goto("/search?query=chemistry&sort=number&order=asc");
    await expect(page.locator(".course-card").first()).toBeVisible();
    await page.getByRole("link", { name: "Page 2", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await page.getByText(/^Sort by:/).click();
    await expect(page.getByText("Sort options")).toBeVisible();
  });

  test("words with a subject filter search within it, sorted by number", async ({
    page,
  }) => {
    await page.goto(
      "/search?query=introduction&subjects%5B%5D=600&sort=number&order=desc",
    );
    const numbers = await page.locator(".course-card .codes").allInnerTexts();
    expect(numbers.length).toBeGreaterThan(1);
    expect(numbers.every((codes) => codes.includes("MATH"))).toBe(true);
    const parsed = numbers.map((codes) =>
      Number(/MATH (\d+)/.exec(codes)?.[1]),
    );
    expect(parsed).toEqual([...parsed].sort((a, b) => b - a));
  });

  test("Clear empties the fields without leaving the page", async ({
    page,
  }) => {
    await page.goto("/search?query=calculus&subjects%5B%5D=600");
    const url = page.url();
    await expect(
      page.getByRole("button", { name: "Remove Mathematics" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue(
      "",
    );
    await expect(
      page.getByRole("button", { name: "Remove Mathematics" }),
    ).toHaveCount(0);
    expect(page.url()).toBe(url);
    await expect(page.locator(".course-card").first()).toBeVisible();
  });
});
