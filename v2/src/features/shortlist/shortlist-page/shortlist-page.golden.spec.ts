import { expect } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "shortlist-page",
  path: "/shortlist?courses=gxsj,gmup,kxsx",
  selector: ".shortlist-page",
});

defineGolden({
  name: "shortlist-page-cards",
  path: "/shortlist?courses=qtum,bqbb,kxsx&view=cards",
  selector: ".shortlist-page",
});

defineGolden({
  name: "shortlist-page-picker",
  path: "/shortlist",
  selector: ".shortlist-page",
  prepare: async (page) => {
    await page.evaluate(() => {
      localStorage.setItem(
        "madgrades.shortlist.v1",
        JSON.stringify({ v: 1, codes: ["gxsj", "gmup"] }),
      );
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".shortlist-col")).toHaveCount(2);
    await expect(
      page.getByRole("combobox", { name: "Add a course" }),
    ).toBeVisible();
  },
});
