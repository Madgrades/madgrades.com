import { expect, test } from "@playwright/test";

// Every headline GPA outside course pages (covered by course.spec.ts) links
// its calculation, and that calculation ends in the same number
// (docs/GPA-PROVENANCE.md).
const pages = [
  "/instructors/wupnv/gage-bonner",
  "/subjects/266/computer-sciences",
  "/terms/spring-2026",
];

test.describe("GPA provenance", { tag: "@journey:explore" }, () => {
  for (const path of pages) {
    test(`${path} cites its headline GPA`, async ({ page }) => {
      await page.goto(path);
      const gpa = page.locator(".numeral.big").first();
      const shown = (await gpa.textContent())?.trim() ?? "";
      expect(shown).toMatch(/^[0-4]\.\d\d$/);

      const dagger = page.locator("a.gpa-footnote").first();
      await expect(dagger).toHaveText("†");
      await expect(dagger).toHaveAttribute("href", "#sources");
      await dagger.click();

      const sources = page.locator("details#sources");
      await expect(sources).toHaveAttribute("open", "");
      await expect(sources.locator(".sc-result").first()).toHaveText(shown);
      await expect(
        sources.locator('.citations-list a[href*=".pdf"]').first(),
      ).toBeVisible();
      await expect(
        sources.locator('.citations-list a[href*=".csv"]').first(),
      ).toBeVisible();
    });
  }
});
