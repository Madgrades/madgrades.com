import { defineGolden } from "../../../../e2e/golden.ts";

// Majors are a Labs experiment: the list is not found until it is on.
defineGolden({
  name: "majors-page",
  path: "/majors",
  selector: ".majors-directory",
  prepare: async (page) => {
    await page
      .context()
      .addCookies([{ name: "mg_labs", value: "majors", url: page.url() }]);
    await page.reload({ waitUntil: "networkidle" });
  },
});
