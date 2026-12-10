import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "gpa-chart",
  path: "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  selector: ".gpa-chart",
});

defineGolden({
  name: "gpa-chart-dots",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: "#gpa-by-term",
  prepare: async (page) => {
    await page
      .locator("#gpa-by-term")
      .getByRole("button", { name: "Dots", exact: true })
      .click();
  },
});
