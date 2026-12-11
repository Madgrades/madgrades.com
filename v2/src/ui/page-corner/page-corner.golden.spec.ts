import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "page-corner-open",
  path: "/about",
  prepare: async (page) => {
    await page.locator("a[data-page-corner]").click();
    await page.locator("dialog[data-peel]").waitFor();
  },
});

defineGolden({
  name: "page-corner-welcome",
  path: "/about?beta=1",
  prepare: async (page) => {
    await page.locator("dialog[data-peel][open]").waitFor();
  },
});

defineGolden({
  name: "page-corner-high-contrast",
  path: "/about",
  prepare: async (page) => {
    await page.evaluate(() => {
      document.documentElement.dataset.contrast = "more";
    });
    await page.locator("a[data-page-corner]").click();
    await page.locator("dialog[data-peel]").waitFor();
  },
});
