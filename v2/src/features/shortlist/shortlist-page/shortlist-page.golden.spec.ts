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

// Seven shared courses: the column heads at their narrowest (#634). The
// desktop shot is at 1840 px, where they once ran into each other.
defineGolden({
  name: "shortlist-page-seven",
  path: "/shortlist?courses=ngri,ixjw,zrlg,puyu,plex,mrai,kxsx",
  // The phone's row runs past the screen, so its shot is the scroll box.
  selector: (projectName) =>
    projectName === "phone" ? ".shortlist-table-scroll" : ".shortlist-head-row",
  prepare: async (page, projectName) => {
    if (projectName === "desktop") {
      await page.setViewportSize({ width: 1840, height: 900 });
    }
    await expect(page.locator(".shortlist-col-head")).toHaveCount(7);
  },
});

// Shared shortlist with Labs catalog-tags on: shows Gen Ed/Breadth, Level,
// the catalog disclaimer, and Guide PDF citations.
defineGolden({
  name: "shortlist-page-catalog",
  path: "/shortlist?courses=ngri,gxsj",
  selector: ".shortlist-page",
  prepare: async (page) => {
    await page.context().addCookies([
      {
        name: "mg_labs",
        value: "catalog-tags",
        url: page.url(),
      },
    ]);
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".shortlist-catalog-source")).toBeVisible();
  },
});
