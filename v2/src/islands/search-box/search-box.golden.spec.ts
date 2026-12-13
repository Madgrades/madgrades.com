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
    await page
      .locator(".search-box-live-bar")
      .first()
      .waitFor({ state: "visible" });
  },
});

defineGolden({
  name: "search-box-header",
  path: "/courses/gxsj/introduction-to-algorithms",
  selector: (project) =>
    project === "phone"
      ? "dialog.search-view[open]"
      : ".search-box-header .search-box-results",
  prepare: async (page, project) => {
    if (project === "phone") {
      await page.getByRole("link", { name: "Search courses" }).click();
    }
    const input =
      project === "phone"
        ? page
            .getByRole("dialog", { name: "Search courses" })
            .getByRole("combobox")
        : page.getByRole("combobox", { name: "Search courses" });
    await input.fill("math");
    await page.locator(".search-box-live").waitFor({ state: "visible" });
    await page.getByRole("option").nth(1).waitFor({ state: "visible" });
  },
});

defineGolden({
  name: "search-box-hero-focused",
  path: "/",
  selector: ".home-hero .search-box-hero.is-focused",
  projects: ["phone"],
  prepare: async (page) => {
    await page.getByRole("combobox").click();
    await page
      .locator(".search-box-hero.is-focused .search-box-try")
      .waitFor({ state: "visible" });
  },
});

// A catalog designation list leading the suggestions (Labs, `catalog-tags`).
// "humanities" names the list but no fixture course, so every course matches
// the same words ("gen", "ed") and ranks by students and recency alone; the
// shot then holds still when the API retunes how it weighs partial matches.
defineGolden({
  name: "search-box-designation",
  path: "/",
  selector: (project) =>
    project === "phone"
      ? ".home-hero .search-box"
      : ".home-hero .search-box-results",
  prepare: async (page) => {
    await page
      .context()
      .addCookies([
        { name: "mg_labs", value: "catalog-tags", url: page.url() },
      ]);
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole("combobox").fill("gen ed humanities");
    await page
      .getByRole("group", { name: "Lists from the course catalog" })
      .waitFor({ state: "visible" });
  },
});
