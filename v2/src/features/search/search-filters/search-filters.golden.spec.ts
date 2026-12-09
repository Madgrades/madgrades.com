import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "search-filters",
  path: "/search?query=calculus",
  prepare: async (page, project) => {
    if (project === "phone") {
      await page.getByRole("button", { name: /^Filters/ }).click();
      await page.getByRole("dialog", { name: "Filters" }).waitFor({
        state: "visible",
      });
    }
  },
  selector: (project) =>
    project === "phone" ? "dialog[open]" : ".search-filters",
});
