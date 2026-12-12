import { expect, type Page } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// COMP SCI's students enrolled each term, opened, with the Labs experiment
// turned on first.
async function open(page: Page): Promise<void> {
  const row = page.locator("[data-flag='subject-enrollment']");
  await row.getByRole("button", { name: "Turn on" }).click();
  await expect(row).toHaveAttribute("data-flag-on", "");
  await page.goto("/subjects/266/computer-sciences", {
    waitUntil: "networkidle",
  });
  await page.locator("[data-enrollment-history] .eh-toggle").click();
  // The chart opens under the pointer; move it off so no tip shows.
  await page.mouse.move(0, 0);
}

defineGolden({
  name: "subject-enrollment",
  path: "/labs",
  selector: "[data-enrollment-history]",
  prepare: open,
});

// A small subject's chart, with terms it offered no courses.
defineGolden({
  name: "subject-enrollment-gaps",
  path: "/labs",
  selector: "[data-enrollment-history]",
  projects: ["phone"],
  prepare: async (page) => {
    const row = page.locator("[data-flag='subject-enrollment']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await page.goto("/subjects/185", { waitUntil: "networkidle" });
    await page.locator("[data-enrollment-history] .eh-toggle").click();
    await page.mouse.move(0, 0);
  },
});
