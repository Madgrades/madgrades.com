import { expect, test, type Locator } from "@playwright/test";

const algorithms = "641b1ff9-9047-3bfe-ada1-1cb95eb9c07a";
const legacyAlgorithms = "1f36cc02-0eee-3fcf-be09-1ad17aecf83c";
const linearAlgebra = "d7d1cfd4-742a-30c0-997e-00a3ce4c6086";

/** Picks `label` in a searchable picker (the OptionSelect combobox). */
async function pick(picker: Locator, label: string) {
  await picker.click();
  // The list opens only once the island has hydrated.
  await expect(picker).toHaveAttribute("aria-expanded", "true");
  await picker.fill(label);
  await picker.press("Enter");
}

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
    await pick(page.getByRole("combobox", { name: "Semesters" }), "Fall 2024");
    await expect(page).toHaveURL(/termCode=1252/);
    await expect(
      page
        .getByText("Introduction to Algorithms: Cumulative vs. Fall 2024")
        .first(),
    ).toBeVisible();
  });

  test("a v1 course ID redirects to the course", async ({ page }) => {
    const response = await page.request.get(`/courses/${legacyAlgorithms}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(`/courses/${algorithms}`);
  });

  test("text stuck to a course ID redirects to the course", async ({
    page,
  }) => {
    const response = await page.request.get(
      `/courses/${algorithms}%20Hey%20ever%20since..?termCode=1172`,
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(
      `/courses/${algorithms}?termCode=1172`,
    );
  });

  test("compares two courses side by side", async ({ page }) => {
    await page.goto(`/courses/${algorithms}`);
    await page
      .getByRole("link", { name: "Compare with another course" })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/search\\?compareWith=${algorithms}`),
    );
    await page.goto(`/search?compareWith=${algorithms}&query=linear%20algebra`);
    await page
      .getByRole("link", { name: "Compare with this course" })
      .first()
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/courses/${algorithms}\\?compareWith=`),
    );
    await expect(
      page.getByRole("link", { name: "Remove comparison" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Replace course" }),
    ).toHaveCount(2);
    await page.goto(`/courses/${algorithms}?compareWith=${linearAlgebra}`);
    await pick(
      page.getByRole("combobox", { name: "Semesters" }).nth(1),
      "Fall 2025",
    );
    await expect(page).toHaveURL(/course2TermCode=1262/);
    await expect(page).toHaveURL(new RegExp(`compareWith=${linearAlgebra}`));
  });

  test("an unknown course is a 404", async ({ page }) => {
    const response = await page.goto(
      "/courses/00000000-0000-0000-0000-000000000000",
    );
    expect(response?.status()).toBe(404);
  });
});
