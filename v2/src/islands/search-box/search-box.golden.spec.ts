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
