import type { Page } from "@playwright/test";
import { defineGolden } from "../../../../e2e/golden.ts";

/** Turns on the Labs `catalog-tags` flag, which designation lists need. */
async function withCatalogTags(page: Page): Promise<void> {
  await page
    .context()
    .addCookies([{ name: "mg_labs", value: "catalog-tags", url: page.url() }]);
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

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
  prepare: withCatalogTags,
});

// The filters' tag groups, one open with a tag chosen.
defineGolden({
  name: "search-page-tag-filters",
  path: "/search?designation=core-gened%2Fsocial-and-behavioral-science",
  selector: ".catalog-tags",
  prepare: async (page, project) => {
    await withCatalogTags(page);
    if (project === "phone") {
      await page.getByRole("button", { name: /^Filters/ }).click();
    }
  },
});

// The list's chip beside others in the summary row: its long name wraps
// within the row's width instead of scrolling off a phone.
defineGolden({
  name: "search-page-designation-chips",
  path: "/search?designation=core-gened%2Fsocial-and-behavioral-science&subjects=266&level=600",
  selector: ".search-page .chips-row",
  prepare: withCatalogTags,
});
