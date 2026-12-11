import { expect } from "@playwright/test";
import { defineGolden } from "../../../e2e/golden.ts";

// Every GPA calculation in the same MathML style (#671): the block form in
// the shortlist's footnotes and the inline form in a GPA by term table's §
// rows. A page's "Sources & calculation" has its goldens in
// sources-calculation and course-comparison.
defineGolden({
  name: "gpa-equation-shortlist",
  path: "/shortlist?courses=gxsj,gmup,kxsx&view=cards",
  selector: ".shortlist-footnotes",
  prepare: async (page) => {
    await expect(page.locator(".shortlist-footnotes math")).toHaveCount(3);
  },
});

defineGolden({
  name: "gpa-equation-term-rows",
  path: "/subjects/266/computer-sciences",
  selector: "#gpa-by-term .citations-list",
  prepare: async (page) => {
    // The first three of the list's 59 rows.
    await page.addStyleTag({
      content: "#gpa-by-term .citation-row:nth-child(n + 4) { display: none }",
    });
    await page
      .locator("#gpa-by-term details.citations")
      .evaluate((details) => {
        (details as HTMLDetailsElement).open = true;
      });
  },
});
