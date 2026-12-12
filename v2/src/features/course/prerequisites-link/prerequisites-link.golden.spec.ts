import { expect } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// PSYCH 403's course page row, with the Labs experiment turned on first.
defineGolden({
  name: "prerequisites-link",
  path: "/labs",
  selector: "[data-prerequisites-link]",
  prepare: async (page) => {
    const row = page.locator("[data-flag='prerequisites']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await page.goto("/courses/nzbq/psychology-of-personality", {
      waitUntil: "networkidle",
    });
  },
});
