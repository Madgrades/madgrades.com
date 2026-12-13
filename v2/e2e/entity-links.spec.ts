import { expect, test } from "@playwright/test";

// In the e2e fixture (e2e/fixture/): COMP SCI 252 / E C E 252 and
// PHYSICS 104, which GAGE BONNER taught.
const computerEngineering =
  "/courses/ixjw/introduction-to-computer-engineering";
const physics104 = "/courses/kxsx/general-physics";

test.describe(
  "links to instructor and subject pages",
  {
    tag: "@journey:course",
  },
  () => {
    test("a course's listing chips open their subjects' pages", async ({
      page,
    }) => {
      await page.goto(computerEngineering);
      await page.getByRole("link", { name: "E C E", exact: true }).click();
      await expect(page).toHaveURL(/\/subjects\/\d+\/[a-z0-9-]+$/);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test("a picked instructor links to their own page", async ({ page }) => {
      await page.goto(physics104);
      const list = page.locator(".course-instructors");
      await list.getByText(/Show all \d+ instructors/).click();
      await list
        .getByRole("link", { name: "Filter chart by GAGE BONNER" })
        .click();
      await expect(page).toHaveURL(/instructorId=/);
      await list
        .getByRole("link", { name: "GAGE BONNER", exact: true })
        .click();
      await expect(page).toHaveURL("/instructors/wupnv/gage-bonner");
    });

    test("a course's instructor tiles open their profile on name click and filter on tile click", async ({
      page,
    }) => {
      await page.goto(physics104);
      const list = page.locator(".course-instructors");
      await list.getByText(/Show all \d+ instructors/).click();
      await list
        .getByRole("link", { name: "GAGE BONNER", exact: true })
        .click();
      await expect(page).toHaveURL("/instructors/wupnv/gage-bonner");

      await page.goto(physics104);
      await list.getByText(/Show all \d+ instructors/).click();
      await list
        .getByRole("link", { name: "Filter chart by GAGE BONNER" })
        .click();
      await expect(page).toHaveURL(/instructorId=/);
      await expect(
        list.getByRole("link", {
          name: "Showing GAGE BONNER, clear chart filter",
        }),
      ).toBeVisible();
    });

    test("directory instructor and subject rows open their pages", async ({
      page,
    }) => {
      await page.goto("/explore/instructor");
      await expect(page).toHaveURL(/\/instructors$/);
      const instructor = page.locator("a.directory-row").first();
      await expect(instructor).toHaveAttribute(
        "href",
        /^\/instructors\/[a-z]+/,
      );
      await page.goto("/explore/subject");
      await expect(page).toHaveURL(/\/subjects$/);
      const subject = page.locator("a.directory-row").first();
      await expect(subject).toHaveAttribute(
        "href",
        /^\/subjects\/\w+\/[a-z0-9-]+$/,
      );
    });

    test("bare subject codes and stale slugs 301-redirect to canonical, preserving query strings", async ({
      request,
    }) => {
      const bare = await request.get("/subjects/266", { maxRedirects: 0 });
      expect(bare.status()).toBe(301);
      expect(bare.headers().location).toBe("/subjects/266/computer-sciences");

      const withQuery = await request.get(
        "/subjects/266?levels=200&term=1272",
        { maxRedirects: 0 },
      );
      expect(withQuery.status()).toBe(301);
      expect(withQuery.headers().location).toBe(
        "/subjects/266/computer-sciences?levels=200&term=1272",
      );

      const stale = await request.get("/subjects/266/old-name?levels=500", {
        maxRedirects: 0,
      });
      expect(stale.status()).toBe(301);
      expect(stale.headers().location).toBe(
        "/subjects/266/computer-sciences?levels=500",
      );
    });

    test("a subject page shows grade distribution above courses and links to course pages", async ({
      page,
    }) => {
      await page.goto("/subjects/266/computer-sciences");
      await expect(
        page.getByRole("heading", { level: 1, name: "Computer Sciences" }),
      ).toBeVisible();
      await expect(page.locator("#overall-grades")).toBeVisible();
      await expect(page.locator(".level-group").first()).toBeVisible();
      await expect(page.locator(".course-card").first()).toBeVisible();
      const chartBox = await page.locator("#grade-chart").boundingBox();
      const firstCourseBox = await page
        .locator(".course-card")
        .first()
        .boundingBox();
      expect(chartBox).not.toBeNull();
      expect(firstCourseBox).not.toBeNull();
      expect(chartBox?.y ?? Infinity).toBeLessThan(firstCourseBox?.y ?? 0);
    });

    test("subject page level pills combine with each other and the offered term filter", async ({
      page,
    }) => {
      await page.goto("/subjects/266/computer-sciences");
      const controls = page.getByRole("group", { name: "Filter courses" });
      const count = page.locator(".catalog-summary .subtitle");
      await expect(count).toHaveText("6 courses");
      await expect(controls.getByRole("link", { name: "Clear" })).toHaveCount(
        0,
      );

      // Toggle 200s on.
      await controls.getByRole("link", { name: "200s", exact: true }).click();
      await expect(page).toHaveURL(
        "/subjects/266/computer-sciences?levels=200#courses",
      );
      await expect(count).toHaveText("2 courses");
      await expect(
        controls.getByRole("link", { name: "200s", exact: true }),
      ).toHaveAttribute("aria-current", "true");
      await expect(page.locator(".level-group")).toHaveCount(1);

      // Combine with Offered Fall 2026 without losing 200s.
      await controls.getByRole("link", { name: /Offered Fall 2026/ }).click();
      await expect(page).toHaveURL(
        "/subjects/266/computer-sciences?levels=200&term=1272#courses",
      );
      await expect(count).toHaveText("1 course");
      await expect(
        controls.getByRole("link", { name: "200s", exact: true }),
      ).toHaveAttribute("aria-current", "true");
      await expect(
        controls.getByRole("link", { name: /Offered Fall 2026/ }),
      ).toHaveAttribute("aria-current", "true");

      // Combine 500s alongside 200s and term.
      await controls.getByRole("link", { name: "500s", exact: true }).click();
      await expect(page).toHaveURL(
        "/subjects/266/computer-sciences?levels=200,500&term=1272#courses",
      );
      await expect(count).toHaveText("4 courses");
      await expect(page.locator(".level-group")).toHaveCount(2);

      // Toggle 200s off while keeping 500s and term.
      await controls.getByRole("link", { name: "200s", exact: true }).click();
      await expect(page).toHaveURL(
        "/subjects/266/computer-sciences?levels=500&term=1272#courses",
      );
      await expect(count).toHaveText("3 courses");

      // Clear resets both level and term filters.
      await controls
        .getByRole("link", { name: "Clear (2)", exact: true })
        .click();
      await expect(page).toHaveURL("/subjects/266/computer-sciences#courses");
      await expect(count).toHaveText("6 courses");
    });

    test("an instructor page timeline cell opens the course filtered to that instructor and term", async ({
      page,
    }) => {
      await page.goto("/instructors/vzghw/marc-renault");
      await expect(
        page.getByRole("heading", { level: 1, name: "MARC RENAULT" }),
      ).toBeVisible();
      const cell = page.locator(".instructor-timeline a.taught").first();
      await expect(cell).toBeVisible();
      await cell.click();
      await expect(page).toHaveURL(
        /\/courses\/.+\?instructorId=.+&termCode=\d+/,
      );
    });
  },
);
