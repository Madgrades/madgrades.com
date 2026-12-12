import { expect } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// MATH's "Where to start", with the Labs experiment turned on first.
defineGolden({
  name: "where-to-start",
  path: "/labs",
  selector: "[data-where-to-start]",
  prepare: async (page) => {
    const row = page.locator("[data-flag='where-to-start']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await page.goto("/subjects/600", { waitUntil: "networkidle" });
  },
});
