import { expect, test } from "@playwright/test";

test.describe(
  "explore redirects and directories",
  { tag: "@journey:explore" },
  () => {
    test("redirects /explore paths with 301 and preserves mappable filters", async ({
      request,
    }) => {
      const cases: readonly [string, string][] = [
        ["/explore", "/subjects"],
        ["/explore/course", "/subjects"],
        [
          "/explore/courses?subjects=266&instructors=6043085&sort=gpa&page=2",
          "/search?subjects=266&instructors=0006043085",
        ],
        [
          "/explore?minCountAvg=10&minGpaTotal=10&order=desc&page=3&sort=gpa",
          "/subjects",
        ],
        ["/explore/subject", "/subjects"],
        ["/explore/subjects?sort=gpa", "/subjects"],
        ["/explore/subjects?sort=gpa_total", "/subjects?sort=students"],
        ["/explore/instructor", "/instructors"],
        [
          "/explore/instructors?subjects=600&sort=gpa&page=2",
          "/instructors?subjects=600",
        ],
      ];
      for (const [from, expected] of cases) {
        const response = await request.get(from, { maxRedirects: 0 });
        expect(response.status(), from).toBe(301);
        expect(response.headers().location, from).toBe(expected);
      }
    });

    test("header nav shows Courses, Subjects, Instructors, Semesters and Shortlist", async ({
      page,
    }, info) => {
      await page.goto("/subjects");
      if (info.project.name === "phone") {
        await page.locator("header summary.menu-button").click();
      }
      const nav = page.getByRole("navigation", { name: "Main" });
      for (const label of [
        "Courses",
        "Subjects",
        "Instructors",
        "Semesters",
        "Shortlist",
      ]) {
        await expect(nav.getByRole("link", { name: label })).toBeVisible();
      }
      if (info.project.name === "phone") {
        await expect(nav.getByRole("link", { name: "About" })).toBeVisible();
      } else {
        await expect(nav.getByRole("link", { name: "About" })).toBeHidden();
      }
      await expect(nav.getByRole("link", { name: "Explore" })).toHaveCount(0);
    });

    test("/subjects lists all subjects A to Z with mini histograms and no GPA", async ({
      page,
    }) => {
      await page.goto("/subjects");
      await expect(
        page.getByRole("heading", { level: 1, name: "Subjects" }),
      ).toBeVisible();
      const rows = page.locator(".directory-row");
      await expect(rows.first()).toBeVisible();
      await expect(
        page.locator(".directory-row .grade-spark").first(),
      ).toBeVisible();
      await expect(page.locator(".subjects-directory")).not.toContainText(
        /\b[0-4]\.\d\d\b/,
      );
      await page
        .locator(".directory-row", { hasText: "Computer Sciences" })
        .click();
      await expect(page).toHaveURL(/\/subjects\/266\/computer-sciences$/);
    });

    test("/instructors supports search and A to Z browsing without GPA", async ({
      page,
    }) => {
      await page.goto("/instructors");
      await expect(
        page.getByRole("heading", { level: 1, name: "Instructors" }),
      ).toBeVisible();
      await expect(page.locator(".directory-row").first()).toBeVisible();
      await expect(page.locator(".instructors-directory")).not.toContainText(
        /\b[0-4]\.\d\d\b/,
      );

      await page
        .getByRole("navigation", { name: "Browse instructors by letter" })
        .getByRole("link", { name: "M", exact: true })
        .click();
      await expect(page).toHaveURL(/\/instructors\?letter=M/);
      await expect(page.locator(".directory-row").first()).toBeVisible();

      const search = page.getByRole("searchbox", {
        name: "Search instructors",
      });
      await search.fill("renault");
      await search.press("Enter");
      await expect(page).toHaveURL(/\/instructors\?query=renault/);
      await page.locator(".directory-row", { hasText: "MARC RENAULT" }).click();
      await expect(page).toHaveURL(/\/instructors\/[a-z]+/);
    });

    test("/instructors?letter=Z filters strictly by leading Z and scrolls active letter into view on phone", async ({
      page,
    }, info) => {
      await page.goto("/instructors?letter=Z");
      const rows = page.locator(".directory-row .name");
      await expect(rows.first()).toBeVisible();
      const names = await rows.allTextContents();
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        expect(name.trim().toUpperCase().startsWith("Z"), name).toBe(true);
      }

      if (info.project.name === "phone") {
        const strip = page.locator(".instructors-directory .letters");
        const active = strip.locator('[aria-current="page"]');
        await expect(active).toHaveText("Z");
        const metrics = await strip.evaluate((bar) => {
          const current = bar.querySelector('[aria-current="page"]');
          const barRect = bar.getBoundingClientRect();
          const activeRect = current?.getBoundingClientRect();
          return {
            scrollLeft: bar.scrollLeft,
            barLeft: barRect.left,
            barRight: barRect.right,
            activeLeft: activeRect?.left ?? -1,
            activeRight: activeRect?.right ?? -1,
            windowScrollY: window.scrollY,
          };
        });
        expect(metrics.scrollLeft).toBeGreaterThan(0);
        expect(metrics.activeLeft).toBeGreaterThanOrEqual(metrics.barLeft - 1);
        expect(metrics.activeRight).toBeLessThanOrEqual(metrics.barRight + 1);
        expect(metrics.windowScrollY).toBe(0);
      }
    });
  },
);
