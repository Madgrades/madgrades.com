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

// Labs flags on: the Labs link counts them. The mg_labs cookie needs no key,
// unlike the owner's.
defineGolden({
  name: "site-footer-labs",
  path: "/about",
  selector: "footer.site-footer",
  prepare: async (page) => {
    await page
      .context()
      .addCookies([
        { name: "mg_labs", value: "gpa-trends_majors", url: page.url() },
      ]);
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
  },
});
