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
      await expect(page).toHaveURL(/\/subjects\/\d+$/);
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
      await list.getByRole("link", { name: "GAGE BONNER", exact: true }).click();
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
      await expect(subject).toHaveAttribute("href", /^\/subjects\/\w+$/);
    });

    test("a subject page groups courses by level and links to course pages", async ({
      page,
    }) => {
      await page.goto("/subjects/266");
      await expect(
        page.getByRole("heading", { level: 1, name: "Computer Sciences" }),
      ).toBeVisible();
      await expect(page.locator(".level-group").first()).toBeVisible();
      await expect(page.locator(".course-card").first()).toBeVisible();
      await expect(page.locator("#overall-grades")).toBeVisible();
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
