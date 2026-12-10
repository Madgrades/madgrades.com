import { defineGolden } from "../../../e2e/golden.ts";

defineGolden({
  name: "site-footer",
  path: "/about",
  selector: "footer.site-footer",
});

defineGolden({
  name: "site-footer-high-contrast",
  path: "/",
  selector: "footer.site-footer",
  prepare: async (page) => {
    await page.evaluate(() => {
      document.documentElement.dataset.contrast = "more";
    });
  },
});
