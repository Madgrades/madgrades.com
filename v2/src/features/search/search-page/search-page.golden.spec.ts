import { defineGolden } from "../../../../e2e/golden.ts";

defineGolden({
  name: "search-page",
  path: "/search?query=calculus",
  selector: ".search-page",
});

defineGolden({
  name: "search-page-browse",
  path: "/search",
  selector: ".search-page",
});

defineGolden({
  name: "search-page-quick-filters",
  path: "/search?level=200&level=300&offering=every-term",
  selector: ".search-page",
});

defineGolden({
  name: "search-page-instructor-match",
  path: "/search?query=renault",
  selector: ".search-page",
});

// A catalog designation's list (Labs, `catalog-tags`): its heading, count and
// source line, with the Filters button beside them on phones.
defineGolden({
  name: "search-page-designation-heading",
  path: "/search?designation=core-gened%2Fsocial-and-behavioral-science",
  selector: ".search-page .heading",
  prepare: async (page) => {
    await page
      .context()
      .addCookies([
        { name: "mg_labs", value: "catalog-tags", url: page.url() },
      ]);
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
  },
});
