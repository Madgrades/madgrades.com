import { expect, test } from "@playwright/test";

// The fixture's course-db carries every program of the Guide, with grades
// for only its cut-down courses: COMP SCI 300 and 577 among them.
const computerSciences = "/majors/computer-sciences-bs";

test.describe("Majors in Labs", { tag: "@journey:flags" }, () => {
  test("are not found until the visitor turns them on", async ({ page }) => {
    for (const path of ["/majors", computerSciences]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }

    await page.goto("/labs");
    const row = page.locator("[data-flag='majors']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await row.locator("[data-flag-page]").click();

    await expect(page).toHaveURL(/\/majors$/);
    await page
      .getByRole("link", { name: "Computer Sciences, BS", exact: true })
      .click();
    await expect(page).toHaveURL(computerSciences);
    await expect(page.locator("h1")).toHaveText("Computer Sciences, BS");
  });

  test("show a major's groups as course cards, with one notice", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    const response = await page.goto(computerSciences);
    expect(response?.status()).toBe(200);

    const notice = page.locator("[data-major-notice]");
    await expect(notice).toHaveCount(1);
    await expect(notice).toContainText(
      "Not official, and may be wrong or out of date.",
    );
    for (const name of ["Guide", "Degree Audit (DARS)", "academic advisor"]) {
      await expect(notice.getByRole("link", { name })).toHaveCount(1);
    }

    const groups = page.locator("[data-major-group]");
    await expect(groups.first()).toContainText("Take all of these");
    await expect(page.getByText("Pick one").first()).toBeVisible();
    const card = page
      .locator("[data-major-requirements] .course-card")
      .filter({ hasText: "COMP SCI 300" })
      .first();
    await expect(card.locator("a").first()).toHaveAttribute(
      "href",
      /^\/courses\//,
    );
    await expect(page.locator(".source-attribution")).toContainText(
      "Undergraduate Guide",
    );
  });

  test("a program that isn't a major is not found", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    const response = await page.goto("/majors/computer-sciences-certificate");
    expect(response?.status()).toBe(404);
  });
});
