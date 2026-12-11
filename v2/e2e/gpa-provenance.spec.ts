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
      await expect(sources.locator(".math-result").first()).toHaveText(shown);
      await expect(
        sources.locator('.citations-list a[href*=".pdf"]').first(),
      ).toBeVisible();
      await expect(
        sources.locator('.citations-list a[href*=".csv"]').first(),
      ).toBeVisible();
    });
  }
});

// Each GPA in a GPA by term table links to its term's citation row, which
// shows the same GPA's calculation from its counts (#592, #671).
test.describe("GPA by term citations", { tag: "@journey:explore" }, () => {
  test("a table GPA's dagger opens its term's row with the same GPA", async ({
    page,
  }) => {
    await page.goto("/subjects/266/computer-sciences");
    const card = page.locator("#gpa-by-term");
    await card.getByRole("button", { name: "Table", exact: true }).click();
    const cell = card.locator("td:has(a.term-cite)").first();
    const shown = ((await cell.textContent()) ?? "").replace("§", "").trim();
    expect(shown).toMatch(/^[0-4]\.\d\d$/);
    const dagger = cell.locator("a.term-cite");
    const id = ((await dagger.getAttribute("href")) ?? "").slice(1);
    await dagger.click();

    const row = page.locator(`[id="${id}"]`);
    await expect(row).toBeVisible();
    const math = row.locator(".citation-gpa math");
    await expect(math.locator(".math-result")).toHaveText(shown);
  });
});
