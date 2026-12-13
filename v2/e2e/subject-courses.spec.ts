import { expect, test } from "@playwright/test";

// In the e2e fixture (e2e/fixture/), whose newest term is Fall 2026, MATH
// has 4 courses taught since Spring 2024 and 3 that weren't: MATH 136 (last
// Fall 2018), 621 and 627 (last Fall 2023). ANTHRO has only ANTHRO 107,
// last taught Spring 2004 (#780).
const math = "/subjects/600";
const anthropology = "/subjects/156";

test.describe(
  "subject course list folds older courses",
  { tag: "@journey:course" },
  () => {
    test("current courses lead; older ones open from the bottom", async ({
      page,
    }) => {
      await page.goto(math);
      const courses = page.locator("section#courses");
      const older = courses.locator("details#older-courses");
      const olderSummary = older.locator("summary");

      await expect(courses.locator(".levels .course-card")).toHaveCount(4);
      await expect(
        courses.locator(".levels").getByText("Not offered since"),
      ).toHaveCount(0);
      await expect(olderSummary).toHaveText(
        "Not offered in the last 3 years (3 courses)",
      );
      await expect(courses.locator(".catalog-summary .subtitle")).toHaveText(
        "4 courses",
      );
      await expect(older).not.toHaveAttribute("open");
      await expect(older.locator(".course-card").first()).toBeHidden();

      await olderSummary.click();
      await expect(older).toHaveAttribute("open");
      const rows = older.locator(".course-card");
      await expect(rows).toHaveCount(3);
      await expect(rows.nth(0)).toContainText("MATH 136");
      await expect(rows.nth(0)).toContainText("Last taught Fall 2018");
      await expect(rows.nth(1)).toContainText("MATH 621");
      await expect(rows.nth(2)).toContainText("MATH 627");
      await rows.nth(0).click();
      await expect(page).toHaveURL(/\/courses\/enof\//);
    });

    test("a level with only older courses shows them with a note", async ({
      page,
    }) => {
      await page.goto(`${math}?levels=100`);
      const courses = page.locator("section#courses");
      await expect(courses.locator("details#older-courses")).toHaveCount(0);
      await expect(courses.locator(".older-note")).toHaveText(
        "None of these courses have been offered since Fall 2018.",
      );
      await expect(courses.locator(".levels")).toContainText(
        "Last taught Fall 2018",
      );
      await expect(courses.locator(".levels .course-card")).toHaveCount(1);
      await expect(courses.locator(".levels")).toContainText("MATH 136");
    });

    test("a subject whose courses are all older lists them as usual", async ({
      page,
    }) => {
      await page.goto(anthropology);
      const courses = page.locator("section#courses");
      await expect(courses.locator("details#older-courses")).toHaveCount(0);
      await expect(courses.locator(".older-note")).toHaveText(
        "None of these courses have been offered since Spring 2004.",
      );
      await expect(courses.locator(".levels")).toContainText(
        "Last taught Spring 2004",
      );
      await expect(courses.locator(".levels .course-card")).toHaveCount(1);
      await expect(courses.locator(".levels")).toContainText("ANTHRO 107");
    });

    test("search still finds an older course", async ({ page }) => {
      await page.goto("/search?query=math%20136");
      await expect(page.locator(".course-card").first()).toContainText(
        "MATH 136",
      );
    });

    test("on a phone the first rows under Courses are current", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(math);
      await page.locator("section#courses h2").evaluate((heading) => {
        heading.scrollIntoView({ block: "start" });
      });
      const onScreen = await page
        .locator("section#courses .course-card")
        .evaluateAll((cards) =>
          cards
            .filter((card) => {
              const box = card.getBoundingClientRect();
              return box.height > 0 && box.top < window.innerHeight;
            })
            .map((card) => ({
              text: card.textContent,
              folded: card.closest("details") !== null,
            })),
        );
      expect(onScreen.length).toBeGreaterThan(0);
      for (const card of onScreen) {
        expect(card.folded).toBe(false);
        expect(card.text).not.toContain("Not offered since");
      }
    });
  },
);
