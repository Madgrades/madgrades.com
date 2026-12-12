import { expect, test } from "@playwright/test";

const visibleRows = ".subjects-directory li:not([hidden])";

test.describe("directory filter matches", { tag: "@journey:explore" }, () => {
  test("/subjects marks what a ?q= filter matched", async ({ page }) => {
    await page.goto("/subjects?q=computer+scie");
    const row = page.locator(visibleRows, { hasText: "Computer Sciences" });
    await expect(row.locator("[data-row-name] mark")).toHaveText([
      "Computer",
      "Scie",
    ]);
    await page.goto("/subjects?q=comp+sci");
    await expect(row.locator("[data-row-code] mark")).toHaveText([
      "COMP",
      "SCI",
    ]);
  });

  test("/subjects finds typos and marks as the filter changes", async ({
    page,
  }) => {
    await page.goto("/subjects");
    const filter = page.getByRole("searchbox", { name: "Filter subjects" });
    await filter.fill("computer scei");
    const row = page.locator(visibleRows, { hasText: "Computer Sciences" });
    await expect(row).toBeVisible();
    await expect(row.locator("[data-row-name] mark")).toHaveText([
      "Computer",
      "Sciences",
    ]);
    await expect(page).toHaveURL(/\/subjects\?q=computer\+scei$/);

    await filter.fill("cs");
    await expect(row.locator("[data-row-code] mark")).toHaveText(["C", "S"]);

    await filter.fill("");
    await expect(page.locator(".subjects-directory mark")).toHaveCount(0);
  });

  test("/instructors marks what a name search matched", async ({ page }) => {
    await page.goto("/instructors?query=renault");
    const row = page.locator(".instructors-directory .directory-row", {
      hasText: "RENAULT",
    });
    await expect(row.first().locator("mark")).toHaveText(["RENAULT"]);
  });
});
