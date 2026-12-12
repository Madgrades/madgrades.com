import { defineGolden } from "../../../../e2e/golden.ts";

// Majors are a Labs experiment: the page is not found until it is on.
defineGolden({
  name: "major-page",
  path: "/majors/computer-sciences-bs",
  selector: ".major-page",
  prepare: async (page) => {
    await page
      .context()
      .addCookies([{ name: "mg_labs", value: "majors", url: page.url() }]);
    await page.reload({ waitUntil: "networkidle" });
  },
});
