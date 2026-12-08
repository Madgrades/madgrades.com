import { test } from "@playwright/test";

// Full-page screenshots of every page, light and dark, for comparing with
// today's site. Run with SHOTS_DIR set; skipped otherwise.
const dir = process.env.SHOTS_DIR;
const algorithms = "641b1ff9-9047-3bfe-ada1-1cb95eb9c07a";
const linearAlgebra = "d7d1cfd4-742a-30c0-997e-00a3ce4c6086";

const pages: Record<string, string> = {
  home: "/",
  search: "/search?query=calculus",
  course: `/courses/${algorithms}`,
  "course-instructor": `/courses/${algorithms}?termCode=1252`,
  compare: `/courses/${algorithms}?compareWith=${linearAlgebra}`,
  explore: "/explore",
  "explore-instructors": "/explore/instructors",
  "explore-subjects": "/explore/subjects",
  about: "/about",
  "not-found": "/nope",
};
const trial = ["home", "course", "explore"];

test.describe("screenshots", { tag: "@screens" }, () => {
  test.skip(dir === undefined, "SHOTS_DIR is not set");

  for (const scheme of ["light", "dark"] as const) {
    test.describe(scheme, () => {
      test.use({ colorScheme: scheme });

      for (const [name, path] of Object.entries(pages)) {
        test(name, async ({ page }, info) => {
          await page.goto(path, { waitUntil: "networkidle" });
          await page.screenshot({
            path: `${dir ?? ""}/${name}-${scheme}-${info.project.name}.png`,
            fullPage: true,
          });
        });
      }

      for (const name of trial) {
        for (const look of ["parity", "clean"] as const) {
          test(`${name} ${look}`, async ({ page }, info) => {
            const path = pages[name] ?? "/";
            const join = path.includes("?") ? "&" : "?";
            await page.goto(`${path}${join}theme=${look}`, {
              waitUntil: "networkidle",
            });
            const device = info.project.name === "phone" ? "phone" : "desktop";
            await page.screenshot({
              path: `${dir ?? ""}/theme-trial/${name}-${look}-${scheme}-${device}.png`,
              fullPage: true,
            });
          });
        }
      }
    });
  }
});
