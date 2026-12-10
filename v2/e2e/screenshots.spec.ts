import { test } from "@playwright/test";

// Full-page screenshots of every page, light and dark, for comparing with
// today's site. Run with SHOTS_DIR set; skipped otherwise.
const dir = process.env.SHOTS_DIR;
const algorithms = "gxsj";
const linearAlgebra = "gmup";

const pages: Record<string, string> = {
  home: "/",
  catalog: "/search",
  search: "/search?query=calculus",
  subjects: "/subjects",
  instructors: "/instructors",
  course: `/courses/${algorithms}`,
  "course-focused": `/courses/${algorithms}?instructorId=0006043085`,
  "course-instructor": `/courses/${algorithms}?termCode=1252`,
  compare: `/courses/${algorithms}?compareWith=${linearAlgebra}`,
  subject: "/subjects/266/computer-sciences",
  instructor: "/instructors/vzghw/marc-renault",
  shortlist: `/shortlist?courses=${algorithms},${linearAlgebra},kxsx`,
  about: "/about",
  ai: "/ai",
  "not-found": "/nope",
};
const trial = ["home", "course", "catalog"];

test.describe("screenshots", { tag: "@screens" }, () => {
  test.skip(dir === undefined, "SHOTS_DIR is not set");

  for (const scheme of ["light", "dark"] as const) {
    test.describe(scheme, () => {
      test.use({ colorScheme: scheme, reducedMotion: "reduce" });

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
