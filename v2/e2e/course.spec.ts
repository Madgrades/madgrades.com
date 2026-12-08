import { expect, test } from "@playwright/test";

const algorithms = "641b1ff9-9047-3bfe-ada1-1cb95eb9c07a";
const legacyAlgorithms = "1f36cc02-0eee-3fcf-be09-1ad17aecf83c";

test.describe("course", { tag: "@journey:course" }, () => {
  test("shows the grade chart, the GPA over time and the range", async ({
    page,
  }) => {
    await page.goto(`/courses/${algorithms}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Introduction to Algorithms",
    );
    await expect(page.locator("#grade-chart")).toBeVisible();
    await expect(page.locator(".gpa-chart")).toBeVisible();
    await expect(page.getByText(/^Fall 1996 to /)).toBeVisible();
    await expect(page).toHaveTitle(/Introduction to Algorithms/);
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description).toContain("COMP SCI 577");
  });

  test("picking a semester puts termCode in the URL", async ({ page }) => {
    await page.goto(`/courses/${algorithms}`);
    await page.getByLabel("Semesters").selectOption({ label: "Fall 2024" });
    await expect(page).toHaveURL(/termCode=1252/);
    await expect(
      page.getByText("Introduction to Algorithms: Fall 2024").first(),
    ).toBeVisible();
  });

  test("a v1 course ID redirects to the course", async ({ page }) => {
    const response = await page.request.get(`/courses/${legacyAlgorithms}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(`/courses/${algorithms}`);
  });

  test("an unknown course is a 404", async ({ page }) => {
    const response = await page.goto(
      "/courses/00000000-0000-0000-0000-000000000000",
    );
    expect(response?.status()).toBe(404);
  });
});
