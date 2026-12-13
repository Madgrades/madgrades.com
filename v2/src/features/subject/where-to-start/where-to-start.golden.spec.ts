import { expect } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// MATH's course list narrowed by the "No requisites needed" chip, with the Labs
// experiment turned on first.
defineGolden({
  name: "where-to-start",
  path: "/labs",
  selector: "#courses",
  prepare: async (page) => {
    const row = page.locator("[data-flag='where-to-start']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await page.goto("/subjects/600?start=1", { waitUntil: "networkidle" });
  },
});
