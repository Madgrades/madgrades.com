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

// Tablet width: the links fold behind the menu, the search box stays (#745).
defineGolden({
  name: "site-header-tablet-menu-open",
  path: "/search?query=calculus",
  projects: ["desktop"],
  selector: "header.site-header",
  prepare: async (page) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await page.locator("header summary.menu-button").click();
  },
});
