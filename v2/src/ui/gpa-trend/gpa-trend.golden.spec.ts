import { defineGolden } from "../../../e2e/golden.ts";

// PSYCH 202's GPA by term with the Labs trend line on. Its grades moved in
// one step, so it gets no line or caption (#717); no fixture course
// qualifies for one.
defineGolden({
  name: "gpa-trend",
  path: "/courses/ngri/introduction-to-psychology",
  selector: "#gpa-by-term",
  prepare: async (page) => {
    await page
      .context()
      .addCookies([{ name: "mg_labs", value: "gpa-trends", url: page.url() }]);
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
  },
});
