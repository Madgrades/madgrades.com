import { expect, test } from "@playwright/test";

test.describe("semester almanac", { tag: "@journey:explore" }, () => {
  test("/terms lists upcoming and graded semesters grouped by academic year", async ({
    page,
  }) => {
    await page.goto("/terms");
    await expect(
      page.getByRole("heading", { level: 1, name: "Semesters" }),
    ).toBeVisible();

    // Upcoming schedule-only term is clearly distinguished from graded terms.
    const upcoming = page.locator(".upcoming-row").first();
    await expect(upcoming).toBeVisible();
    await expect(upcoming).toContainText("Fall 2026");
    await expect(upcoming).toContainText("Grades not released yet");
    await expect(upcoming).toHaveAttribute("href", "/terms/fall-2026");

    // Graded historical terms are grouped by academic year newest first.
    const firstYear = page.locator(".year-row").first();
    await expect(firstYear).toContainText("2025-2026");
    await expect(
      firstYear.getByRole("link", { name: /Spring 2026/ }),
    ).toHaveAttribute("href", "/terms/spring-2026");

    // No GPA numbers in the almanac index.
    await expect(page.locator(".terms-index")).not.toContainText(
      /\b[0-4]\.\d\d\b/,
    );
  });

  test("/terms/spring-2026 shows graded status, courses without GPAs, popular subjects, and adjacent nav", async ({
    page,
  }) => {
    await page.goto("/terms/spring-2026");
    await expect(
      page.getByRole("heading", { level: 1, name: "Spring 2026" }),
    ).toBeVisible();
    await expect(page.locator(".status-pill.graded")).toHaveText("Graded");

    // Largest courses link into course pages filtered to that term, with sparklines and no GPA numbers.
    const courseCard = page.locator(".term-detail .course-card").first();
    await expect(courseCard).toBeVisible();
    await expect(courseCard.locator("a.title")).toHaveAttribute(
      "href",
      /^\/courses\/[a-z]+\?termCode=1264$/,
    );
    await expect(courseCard.locator(".grade-spark")).toBeVisible();
    await expect(page.locator(".term-detail .course-list")).not.toContainText(
      /\b[0-4]\.\d\d\b/,
    );
    // Each says how many grades it gave that term, most first (#728).
    const counts = await page
      .locator(".term-detail .course-card .course-cues")
      .allTextContents();
    const graded = counts.map((text) =>
      Number(
        /([\d,]+) grades? in Spring 2026/.exec(text)?.[1]?.replace(/,/g, ""),
      ),
    );
    expect(graded.length).toBeGreaterThan(1);
    expect(graded.every((n) => n > 0)).toBe(true);
    expect(graded).toEqual([...graded].sort((a, b) => b - a));

    // Popular subjects link into search filtered by subject + term.
    const subjectChip = page
      .locator(".term-detail .chip-list .chip-link")
      .first();
    await expect(subjectChip).toBeVisible();
    await expect(subjectChip).toHaveAttribute(
      "href",
      /^\/search\?subjects=\d+&term=1264$/,
    );

    // Previous and next semester navigation work: Summer 2026 lists
    // courses only, then Fall 2026 awaits its grades.
    await page.locator(".term-nav a.next").click();
    await expect(page).toHaveURL(/\/terms\/summer-2026$/);
    await expect(page.locator(".status-pill.directory-only")).toBeVisible();
    await page.locator(".term-nav a.next").click();
    await expect(page).toHaveURL(/\/terms\/fall-2026$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Fall 2026" }),
    ).toBeVisible();
    await expect(page.locator(".status-pill.upcoming")).toContainText(
      "Grades not released yet",
    );
    await expect(page.locator(".term-detail .chart-card")).toHaveCount(0);
  });

  test("/terms/summer-2020 renders directory-only status without the not-released status or an empty chart", async ({
    page,
  }) => {
    await page.goto("/terms/summer-2020");
    await expect(
      page.getByRole("heading", { level: 1, name: "Summer 2020" }),
    ).toBeVisible();
    await expect(page.locator(".status-pill.directory-only")).toHaveText(
      "No grades available",
    );
    await expect(page.locator(".term-detail")).toContainText(
      "UW-Madison does not publish summer grade reports.",
    );
    await expect(page.locator(".term-detail")).not.toContainText(
      "Grades not released yet",
    );
    await expect(page.locator(".term-detail .chart-card")).toHaveCount(0);
  });

  test("numeric term codes redirect to canonical slugs and unknown slugs return 404", async ({
    request,
  }) => {
    const redirect = await request.get("/terms/1264", { maxRedirects: 0 });
    expect(redirect.status()).toBe(301);
    expect(redirect.headers().location).toBe("/terms/spring-2026");

    const missing = await request.get("/terms/winter-2099");
    expect(missing.status()).toBe(404);
  });

  test("footer and home page link naturally into the semester almanac", async ({
    page,
  }) => {
    await page.goto("/");
    const footerLink = page
      .locator("footer.site-footer")
      .getByRole("link", { name: "Semesters", exact: true });
    await expect(footerLink).toHaveAttribute("href", "/terms");

    const homeTermHeading = page.locator(".offered-next-term h2 a");
    await expect(homeTermHeading).toHaveAttribute("href", "/terms/fall-2026");
  });
});
