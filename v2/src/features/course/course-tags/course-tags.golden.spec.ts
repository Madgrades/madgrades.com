import { defineGolden } from "../../../../e2e/golden.ts";

// PSYCH 202 with both Labs course tags on: the rank tag under the name, and
// the catalog tags with their disclaimer under the grade chart.
const prepare = async (page: import("@playwright/test").Page) => {
  await page.context().addCookies([
    {
      name: "mg_labs",
      value: "enrollment-rank_catalog-tags",
      url: page.url(),
    },
  ]);
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
};

defineGolden({
  name: "enrollment-rank-tag",
  path: "/courses/ngri/introduction-to-psychology",
  selector: ".course-heading",
  prepare,
});

defineGolden({
  name: "catalog-tags",
  path: "/courses/ngri/introduction-to-psychology",
  selector: "[data-catalog-tags]",
  prepare,
});
