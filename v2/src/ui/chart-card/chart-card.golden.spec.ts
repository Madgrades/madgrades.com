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

defineGolden({
  name: "chart-card-table-compare",
  path: "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
  selector: ".main > .chart-card:first-of-type",
  projects: ["phone"],
  prepare: async (page) => {
    await page
      .locator(".main > .chart-card:first-of-type")
      .getByRole("button", { name: "Table", exact: true })
      .click();
  },
});
