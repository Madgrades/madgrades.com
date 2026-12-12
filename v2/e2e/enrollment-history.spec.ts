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
    const toggle = history.locator(".eh-toggle");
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
    // One bar per counted term and no line joining them: the plot's only
    // path is its grid (docs/DESIGN.md, Charts).
    const plot = history.locator(".eh-plot svg");
    expect(await plot.locator("rect.eh-bar").count()).toBeGreaterThan(10);
    await expect(plot.locator("path")).toHaveCount(1);
    await expect(plot.locator("path.eh-grid")).toHaveCount(1);
    await expect(plot.locator("polyline, line")).toHaveCount(0);
    await expect(
      history.getByRole("button", { name: "Bars", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");

    // Its sources come through the grade charts' component. The pinned
    // api-v2 sends no per-term Instructional Report sources yet, so the
    // card credits the reports in one line, with a data issue report.
    const sources = history.locator(".source-attribution");
    await expect(sources).toContainText(
      "UW-Madison Registrar Departmental Instructional Reports",
    );
    await expect(history.locator(".report-trigger")).toBeVisible();
    await expect(
      history.locator('a[href$="madgrades-pdf-archive/tree/main/dir"]'),
    ).toHaveCount(0);

    // A term's tip says its name and how many students enrolled.
    const column = history.locator(".eh-column").last();
    await column.hover();
    await expect(column.locator(".eh-tip")).toBeVisible();
    await expect(column.locator(".eh-tip")).toContainText(
      /^(Fall|Spring) \d{4}(, so far)?(\d[\d,]* students? enrolled|Not offered|No count in the report)$/,
    );

    // Arrow keys move between terms, each tip naming its term. The pointer
    // wins over focus, so it leaves the chart first.
    await page.mouse.move(0, 0);
    const first = history.locator(".eh-column").first();
    await first.focus();
    await expect(first.locator(".eh-tip")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    const second = history.locator(".eh-column").nth(1);
    await expect(second).toBeFocused();
    await expect(second.locator(".eh-tip")).toBeVisible();

    // It saves as a PNG, as the grade charts do.
    const [png] = await Promise.all([
      page.waitForEvent("download"),
      history.getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(png.suggestedFilename()).toBe("comp-sci-577-students-enrolled.png");

    // The table view lists the same terms.
    await history.getByRole("button", { name: "Table" }).click();
    await expect(history.locator("table tbody tr").first()).toBeVisible();
  });
});
