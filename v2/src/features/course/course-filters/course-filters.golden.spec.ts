import { expect } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

// Spanish has the longest timeframe labels; they wrap to two balanced lines
// in segments of one height instead of overlapping.
defineGolden({
  name: "course-filters-timeframe-es",
  path: "/courses/gxsj/introduction-to-algorithms",
  locale: "es",
  projects: ["phone"],
  selector: "[data-filter-sheet] .timeframe-field",
  prepare: async (page) => {
    const open = page.locator("[data-opens-sheet]").first();
    const sheet = page.locator("[data-filter-sheet]").first();
    await expect(async () => {
      if (!(await sheet.isVisible())) {
        await open.click();
      }
      await expect(sheet).toBeVisible({ timeout: 1000 });
    }).toPass();
  },
});
