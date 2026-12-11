import { expect, test, type Page } from "@playwright/test";

// The enrollment history Labs experiment on a course page (introduction to
// algorithms, which the fixture has for most terms since Fall 2006).
const course = "/courses/gxsj/introduction-to-algorithms";

async function turnOn(page: Page): Promise<void> {
  await page.goto("/labs");
  const row = page.locator("[data-flag='enrollment-history']");
  await row.getByRole("button", { name: "Turn on" }).click();
  await expect(row).toHaveAttribute("data-flag-on", "");
}

test.describe("enrollment history", { tag: "@journey:course" }, () => {
  test("is absent from the course page while off", async ({ page }) => {
    const response = await page.goto(course);
    const html = (await response?.text()) ?? "";
    expect(html).not.toContain("enrollment-history");
    await expect(page.locator("[data-enrollment-history]")).toHaveCount(0);
  });

  test("folds a chart of students each term below the grades", async ({
    page,
  }) => {
    await turnOn(page);
    await page.goto(course);
    const history = page.locator("[data-enrollment-history]");
    const toggle = history.locator("summary");
    await expect(toggle.locator(".eh-show")).toHaveText(
      "Show students enrolled each term",
    );
    await expect(toggle.locator(".eh-hide")).toBeHidden();
    await expect(history.locator(".eh-chart")).toBeHidden();
    const grades = await page.locator("#grade-chart").boundingBox();
    const folded = await history.boundingBox();
    expect(folded?.y ?? 0).toBeGreaterThan(grades?.y ?? Infinity);

    await toggle.click();
    await expect(toggle.locator(".eh-hide")).toHaveText(
      "Hide students enrolled each term",
    );
    await expect(toggle.locator(".eh-show")).toBeHidden();
    await expect(history.locator(".eh-chart")).toBeVisible();
    await expect(history.getByRole("heading")).toHaveText(
      "Students enrolled each term",
    );
    await expect(
      history.getByRole("link", { name: "Departmental Instructional Report" }),
    ).toHaveAttribute("href", /madgrades-pdf-archive\/tree\/main\/dir$/);

    // A term's tip says its name and how many students enrolled.
    const column = history.locator(".eh-column").last();
    await column.hover();
    await expect(column.locator(".eh-tip")).toBeVisible();
    await expect(column.locator(".eh-tip")).toContainText(
      /^(Fall|Spring) \d{4}(\d[\d,]* students?|Not offered or no count)$/,
    );

    // The table view lists the same terms.
    await history.getByRole("button", { name: "Table" }).click();
    await expect(history.locator("table tbody tr").first()).toBeVisible();
  });
});
