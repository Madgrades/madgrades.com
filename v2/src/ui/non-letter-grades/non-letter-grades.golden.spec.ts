import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "non-letter-grades-open",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: ".main > .chart-card:first-of-type .non-letter-disclosure",
  prepare: async (page) => {
    await page
      .locator(".main > .chart-card:first-of-type .disclosure-trigger")
      .click();
  },
});
