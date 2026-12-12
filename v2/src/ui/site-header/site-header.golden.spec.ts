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

// Saved courses (a two-digit count, the widest badge): the compact
// shortlist button beside the search button, the logo still centred; below
// 375px the logo shows without its wordmark, with Labs on too.
const saved = Array.from({ length: 12 }, (_, i) => `test${String(i)}`);
for (const [width, labs] of [
  [320, false],
  [375, false],
  [320, true],
] as const) {
  defineGolden({
    name: `site-header-shortlist-${String(width)}${labs ? "-labs" : ""}`,
    path: "/courses/gxsj",
    projects: ["phone"],
    selector: "header.site-header",
    prepare: async (page) => {
      await page.setViewportSize({ width, height: 812 });
      await page.evaluate((codes) => {
        localStorage.setItem(
          "madgrades.shortlist.v1",
          JSON.stringify({ v: 1, codes }),
        );
      }, saved);
      if (labs) {
        // The mg_labs cookie needs no key, unlike the owner's.
        await page
          .context()
          .addCookies([{ name: "mg_labs", value: "majors", url: page.url() }]);
      }
      await page.reload({ waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
    },
  });
}
