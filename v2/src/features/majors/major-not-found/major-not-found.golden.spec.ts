import { defineGolden } from "../../../../e2e/golden.ts";

// An old or unknown major's URL, with Majors turned on in Labs.
defineGolden({
  name: "major-not-found",
  path: "/majors/basket-weaving-ba",
  selector: "[data-major-not-found]",
  prepare: async (page) => {
    await page
      .context()
      .addCookies([{ name: "mg_labs", value: "majors", url: page.url() }]);
    await page.reload({ waitUntil: "networkidle" });
  },
});
