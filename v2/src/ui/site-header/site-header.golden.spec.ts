import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "site-header",
  path: "/search?query=calculus",
  selector: "header.site-header",
});

defineGolden({
  name: "site-header-home",
  path: "/",
  selector: "header.site-header",
});

defineGolden({
  name: "site-header-menu-open",
  path: "/search",
  projects: ["phone"],
  prepare: async (page) => {
    await page.locator("header summary.menu-button").click();
  },
});
