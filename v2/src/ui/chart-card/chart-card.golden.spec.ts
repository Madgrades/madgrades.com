import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "chart-card-table",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: ".main > .chart-card:first-of-type",
  prepare: async (page) => {
    await page
      .locator(".main > .chart-card:first-of-type")
      .getByRole("button", { name: "Table", exact: true })
      .click();
  },
});
