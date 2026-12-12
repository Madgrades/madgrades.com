import { expect, test } from "@playwright/test";

// Courses in the e2e fixture graded with non-letter grades (S/U, CR/N):
// ESL 114 has only CR/N grades, POP HLTH 717 switched from letter grades to
// S/U in Fall 2008, and ART HIST 115 has both kinds in Spring 2026.
const esl114 = "/courses/udbv";
const ludmilaRao = "0003467889";
const popHealth717 = "/courses/ncld";
const artHistory115 = "/courses/lryq";

test.describe("non-letter grades", { tag: "@journey:course" }, () => {
  test("an instructor filter compares two labeled series of non-letter grades", async ({
    page,
  }) => {
    await page.goto(`${esl114}?instructorId=${ludmilaRao}`);
    const chart = page.locator("#grade-chart");
    await expect(chart).toHaveClass(/\bpaired\b/);
    await expect(chart.locator(".non-letter-expanded")).toHaveCount(0);
    // Two bars per grade: all instructors solid, the instructor striped.
    await expect(chart.locator(".col")).toHaveCount(3);
    await expect(chart.locator(".bar.primary")).toHaveCount(3);
    await expect(chart.locator(".bar.compare")).toHaveCount(3);
    const legend = chart.locator(".legend li");
    await expect(legend).toHaveText([
      "All instructors: 78 grades outside A to F",
      "LUDMILA RAO: 14 grades outside A to F",
    ]);
    await expect(legend.nth(1).locator(".swatch.compare")).toBeVisible();
    await expect(chart.locator(".bar.compare").first()).toHaveAttribute(
      "title",
      "CR (Credit): 92.9% (13 grades)",
    );
    // Screen readers get both series from the table.
    const table = chart.locator("table");
    await expect(table.locator("thead th")).toHaveText([
      "Grade",
      "All instructors: share",
      "All instructors: grades",
      "LUDMILA RAO: share",
      "LUDMILA RAO: grades",
    ]);
    await expect(table.locator("tbody tr").first()).toContainText(
      /CR \(Credit\)\s*96\.2%\s*75\s*92\.9%\s*13/,
    );
  });

  test("each term's non-letter counts cite its own Registrar report", async ({
    page,
  }) => {
    await page.goto(esl114);
    const sources = page.locator("details#sources");
    await sources.locator("summary").click();
    await expect(sources).toContainText(
      "Grades outside A to F (All instructors",
    );
    const rows = sources.locator(".citation-row");
    await expect(rows).toHaveCount(6);
    const fall2023 = rows.filter({ hasText: "Fall 2023" });
    await expect(
      fall2023.getByRole("link", { name: /Grade Report p\. 233/ }),
    ).toHaveAttribute("href", /\/sources\/pdf\/1242\.pdf#page=233$/);
    await expect(fall2023.getByRole("link", { name: "CSV" })).toHaveAttribute(
      "href",
      /clean\/grades\/1242\.csv\?plain=1#L5277/,
    );
  });

  test("a term filter cites that term's non-letter grades beside the whole course's", async ({
    page,
  }) => {
    await page.goto(`${esl114}?termCode=1242`);
    const sources = page.locator("details#sources");
    await sources.locator("summary").click();
    const headings = sources.locator("h3");
    // The term's own block, then the whole course's over its own terms,
    // never the whole course's count named for the filtered term.
    await expect(headings).toHaveText([
      "Grades outside A to F (Fall 2023)",
      /^Grades outside A to F \(All instructors, \w+ \d{4} to Fall 2023\)$/,
    ]);
    const blocks = sources.locator(".sc-group");
    await expect(blocks.nth(0).locator(".citation-row")).toHaveCount(1);
    await expect(blocks.nth(0)).toContainText("Fall 2023");
    await expect(blocks.nth(1).locator(".citation-row")).toHaveCount(6);
  });

  test("a course that switched grading mode says which terms each kind is from", async ({
    page,
  }) => {
    await page.goto(popHealth717);
    await expect(page.locator("#grade-chart")).toContainText(
      "A to F grades are from Spring 2006 to Spring 2008. Grades outside A to F are from Spring 2007 to Fall 2014.",
    );

    // A term with only S/U grades is compared like with like.
    await page.goto(`${popHealth717}?termCode=1102`);
    const chart = page.locator("#grade-chart");
    await expect(chart.locator(".legend li")).toHaveText([
      "All semesters: 1,000 grades outside A to F",
      "Fall 2009: 161 grades outside A to F",
    ]);
    await expect(chart).toContainText(
      "Fall 2009 has no A to F grades to compare.",
    );
    await expect(page.locator(".source-attribution").first()).toContainText(
      "Fall 2009 Grade Report (p. 374)",
    );
  });

  test("a term with both kinds keeps them as their own groups", async ({
    page,
  }) => {
    await page.goto(`${artHistory115}?termCode=1264`);
    const chart = page.locator("#grade-chart");
    await expect(chart.locator(".legend li")).toHaveText([
      /^All semesters · \d\.\d\d GPA/,
      /^Spring 2026 · \d\.\d\d GPA/,
    ]);
    await expect(chart.locator(".non-letter-disclosure summary")).toHaveText(
      "37 grades outside A to F (Spring 2026)",
    );
  });
});
