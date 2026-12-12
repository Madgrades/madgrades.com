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

// ESL 114 has only CR and N grades, so its chart is the expanded bars.
defineGolden({
  name: "non-letter-grades-expanded",
  path: "/courses/udbv",
  selector: ".non-letter-expanded",
});
