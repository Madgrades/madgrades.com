import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "chart-card-table",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: ".top .chart-card",
  prepare: async (page) => {
    await page
      .locator(".top .chart-card")
      .getByRole("button", { name: "Table", exact: true })
      .click();
  },
});
