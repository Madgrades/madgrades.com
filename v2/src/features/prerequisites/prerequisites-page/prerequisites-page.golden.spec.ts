import { expect } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// COMP SCI 566, a requirement of three "pick one" groups or standing, with
// MATH 340 ticked, after turning the Labs experiment on.
defineGolden({
  name: "prerequisites-page",
  path: "/labs",
  selector: "main#content",
  prepare: async (page) => {
    const row = page.locator("[data-flag='prerequisites']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await page.evaluate(() => {
      localStorage.setItem("madgrades.prereq-ticks.v1", '["course:gmup"]');
    });
    // The whole page on one screen, so the answer rests on its details
    // rather than sticking to the bottom of the screen over the rows.
    const width = page.viewportSize()?.width ?? 1366;
    await page.setViewportSize({ width, height: 3000 });
    await page.goto("/courses/pmlx/prerequisites", {
      waitUntil: "networkidle",
    });
    await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  },
});
