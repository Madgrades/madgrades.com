import { expect } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// Opened, on a course with most terms since Fall 2006, with the Labs
// experiment turned on first.
defineGolden({
  name: "enrollment-history",
  path: "/labs",
  selector: "[data-enrollment-history]",
  prepare: async (page) => {
    const row = page.locator("[data-flag='enrollment-history']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await page.goto("/courses/gxsj/introduction-to-algorithms", {
      waitUntil: "networkidle",
    });
    await page.locator("[data-enrollment-history] summary").click();
  },
});
