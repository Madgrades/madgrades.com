import { defineGolden } from "../../../../e2e/golden.ts";

// PSYCH 202 with the Labs catalog tags on, under the grade chart: the rank
// row, then the catalog tags with their disclaimer.
const prepare = async (page: import("@playwright/test").Page) => {
  await page.context().addCookies([
    {
      name: "mg_labs",
      value: "catalog-tags",
      url: page.url(),
    },
  ]);
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
};

defineGolden({
  name: "course-tags",
  path: "/courses/ngri/introduction-to-psychology",
  selector: ".course-tags",
  prepare,
});
