import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "course-comparison",
  path: "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  selector: ".course-comparison",
});

// Each compared course's GPA has its own footnote at the bottom of the page,
// headed by its dagger's mark: † for the first course, ‡ for the second.
defineGolden({
  name: "course-comparison-footnotes",
  path: "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  selector: "#sources",
  // As a reader arrives: from the second course's dagger, which opens them.
  prepare: async (page) => {
    await page
      .locator(".summary-card")
      .nth(1)
      .locator("a.gpa-footnote")
      .click();
    await page.locator("#sources-course-2").waitFor({ state: "visible" });
  },
});
