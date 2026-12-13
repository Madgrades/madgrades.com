import type { Page } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// On a course with most terms since Fall 2006, scrolled to.
const course = "/courses/gxsj/introduction-to-algorithms";

async function open(page: Page): Promise<void> {
  await page.locator("[data-enrollment-history]").scrollIntoViewIfNeeded();
}

defineGolden({
  name: "enrollment-history",
  path: course,
  selector: "[data-enrollment-history]",
  prepare: open,
});

// Its sources: the one-line credit, folded.
defineGolden({
  name: "enrollment-history-sources",
  path: course,
  selector: "[data-enrollment-history] .source-attribution",
  prepare: open,
});

// Its per-term citation list, unfolded: each term's Instructional Report
// page, CSV lines and data issue report.
defineGolden({
  name: "enrollment-history-citations",
  path: course,
  selector: "[data-enrollment-history] .source-attribution",
  prepare: async (page) => {
    await open(page);
    await page.locator("[data-enrollment-history] .citations-trigger").click();
  },
});

// The table view, with each term's sources.
defineGolden({
  name: "enrollment-history-table",
  path: course,
  selector: "[data-enrollment-history] .chart-card",
  projects: ["phone"],
  prepare: async (page) => {
    await open(page);
    await page
      .locator("[data-enrollment-history]")
      .getByRole("button", { name: "Table", exact: true })
      .click();
  },
});
