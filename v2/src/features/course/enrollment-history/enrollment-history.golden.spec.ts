import { expect, type Page } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// Opened, on a course with most terms since Fall 2006, with the Labs
// experiment turned on first.
async function open(page: Page): Promise<void> {
  const row = page.locator("[data-flag='enrollment-history']");
  await row.getByRole("button", { name: "Turn on" }).click();
  await expect(row).toHaveAttribute("data-flag-on", "");
  await page.goto("/courses/gxsj/introduction-to-algorithms", {
    waitUntil: "networkidle",
  });
  await page.locator("[data-enrollment-history] .eh-toggle").click();
}

defineGolden({
  name: "enrollment-history",
  path: "/labs",
  selector: "[data-enrollment-history]",
  prepare: open,
});

// Its per-term sources open, as the grade charts' are.
defineGolden({
  name: "enrollment-history-sources",
  path: "/labs",
  selector: "[data-enrollment-history] .source-attribution",
  prepare: async (page) => {
    await open(page);
    await page.locator("[data-enrollment-history] .citations-trigger").click();
    await page.mouse.move(0, 0);
  },
});

// The table view, with each term's sources.
defineGolden({
  name: "enrollment-history-table",
  path: "/labs",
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
