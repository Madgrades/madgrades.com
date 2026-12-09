import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "search-box",
  path: "/",
  selector: ".home-hero .search-box-results",
  prepare: async (page) => {
    await page.getByRole("combobox").fill("algorithms");
    await page.getByRole("option").first().waitFor({ state: "visible" });
  },
});
