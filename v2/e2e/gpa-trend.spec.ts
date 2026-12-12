import { expect, test } from "@playwright/test";

// PSYCH 202 passes every trend rule but the step check (#717): its grades
// moved in one step in 2015, so it gets no straight line. The fixture has
// no course that qualifies; Container API tests draw the line and caption
// (src/ui/gpa-trend/, src/ui/gpa-chart/).
const psychology = "/courses/ngri/introduction-to-psychology";
const algorithms = "/courses/gxsj/introduction-to-algorithms";

test.describe("GPA trend line in Labs", { tag: "@journey:flags" }, () => {
  test("is off until the visitor turns it on at /labs", async ({ page }) => {
    await page.goto(psychology);
    await expect(page.locator("#gpa-by-term")).toBeVisible();
    await expect(page.locator("[data-gpa-trend]")).toHaveCount(0);
    await expect(page.locator(".gpa-trend-line")).toHaveCount(0);

    await page.goto("/labs");
    const row = page.locator("[data-flag='gpa-trends']");
    await expect(row.locator("img")).toHaveAttribute(
      "src",
      "/labs/gpa-trends.webp",
    );
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");

    // A step is not a straight line: PSYCH 202 gets none, and no caption.
    await page.goto(psychology);
    const card = page.locator("#gpa-by-term");
    await expect(card).toBeVisible();
    await expect(page.locator("[data-experiments-pill]")).toHaveAccessibleName(
      "Labs 1: 1 experiment on",
    );
    await expect(card.locator(".gpa-trend-line")).toHaveCount(0);
    await expect(card.locator("[data-gpa-trend]")).toHaveCount(0);

    // A course whose grades don't follow a line gets nothing either.
    await page.goto(algorithms);
    await expect(page.locator("#gpa-by-term")).toBeVisible();
    await expect(page.locator("[data-gpa-trend]")).toHaveCount(0);

    // Turning it off takes it away again.
    await page.goto("/labs");
    await row.getByRole("button", { name: "Turn off" }).click();
    await page.goto(psychology);
    await expect(page.locator("[data-gpa-trend]")).toHaveCount(0);
  });
});
