import { expect, test } from "@playwright/test";

// No page may scroll sideways on a phone. A chart label or a tooltip that
// runs a few pixels past the screen makes the whole page slide, so every
// kind of page is checked at the narrowest common phone widths. The courses
// and instructor are in the e2e fixture (e2e/fixture/).
const pages = [
  "/",
  // Introduction to Algorithms, cross-listed, with a long GPA history.
  "/courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a",
  "/courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a?termCode=1252",
  // Elementary Matrix and Linear Algebra, cross-listed in MATH and COMP SCI.
  "/courses/d7d1cfd4-742a-30c0-997e-00a3ce4c6086",
  // Side-by-side comparison of two courses.
  "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  // Special Topics: Social Perspectives in Environmental Studies, a long title.
  "/courses/135eab6d-cc64-336a-ab6f-91922945f14e",
  "/instructors/0005703142",
  "/subjects/266",
  "/explore",
  "/explore/instructors",
  "/explore/subjects",
  "/search?query=calculus",
  "/about",
  "/ai",
];

test.describe("page width", { tag: "@journey:page-width" }, () => {
  for (const locale of ["en-US", "zh-CN"]) {
    for (const width of [360, 390]) {
      test.describe(`${locale} at ${String(width)} px`, () => {
        test.use({ locale, viewport: { width, height: 800 } });

        for (const path of pages) {
          test(`${path} does not scroll sideways`, async ({ page }, info) => {
            test.skip(info.project.name !== "phone", "phone widths only");
            const response = await page.goto(path);
            expect(response?.status()).toBe(200);
            // A phone widens its layout viewport to fit what overflows, so
            // compare with the width asked for, not innerWidth.
            const scrollWidth = await page.evaluate(
              () => document.documentElement.scrollWidth,
            );
            expect(scrollWidth).toBeLessThanOrEqual(width);
          });
        }
      });
    }
  }
});
