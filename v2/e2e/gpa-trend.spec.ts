import { expect, test } from "@playwright/test";

// PSYCH 202 is the fixture's course whose GPA by term qualifies for a trend
// line (src/domain/course/gpa-trend.ts); COMP SCI 577 doesn't.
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

    await page.goto(psychology);
    const card = page.locator("#gpa-by-term");
    await expect(card.locator("[data-gpa-trend]")).toHaveText(
      /^GPA rose from about \d\.\d{1,2} to \d\.\d{1,2} between 1996 and 2026\. Across all UW courses it (rose|fell) about \d\.\d{1,2} in that time\.\s*COVID-19 semesters$/,
    );
    // One line in each of the bars and dots layers; the dots one shows.
    await expect(card.locator(".gpa-trend-line")).toHaveCount(2);
    await expect(card.locator(".dots-layer .gpa-trend-line")).toBeVisible();
    await expect(card.locator(".dots-layer .gpa-trend-band")).toBeVisible();
    await expect(page.locator("[data-experiments-pill]")).toHaveAccessibleName(
      "Labs 1: 1 experiment on",
    );

    // A course whose grades don't follow a line gets nothing.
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
