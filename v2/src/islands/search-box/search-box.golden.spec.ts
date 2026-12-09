import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "search-box",
  path: "/",
  selector: (project) =>
    project === "phone"
      ? ".home-hero .search-box"
      : ".home-hero .search-box-results",
  prepare: async (page) => {
    await page.getByRole("combobox").fill("algorithms");
    await page.locator(".search-box-live").waitFor({ state: "visible" });
    await page.getByRole("option").first().waitFor({ state: "visible" });
  },
});
