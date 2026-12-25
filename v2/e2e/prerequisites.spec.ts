import { expect, test, type Page } from "@playwright/test";
import { isLab, turnOn } from "./labs.ts";

// The prerequisites Labs experiment: requisites pages and sections. In the
// fixture, PSYCH 403 needs PSYCH 202, and CHEM 361, COMP SCI 566 and
// MATH 467 each take MATH 340 as one option among others.
const psych403 = "/courses/nzbq/psychology-of-personality";
const psych403Prerequisites = `${psych403}/prerequisites`;
const storageKey = "madgrades.prereq-ticks.v1";

/** Waits until the checklist island has read the saved ticks. */
async function hydrated(page: Page): Promise<void> {
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
}

test.describe("requisites pages", { tag: "@journey:course" }, () => {
  test("are missing, and unlinked, while off", async ({ page }) => {
    test.skip(!isLab("prerequisites"), "launched");
    const response = await page.goto(psych403Prerequisites);
    expect(response?.status()).toBe(404);
    const course = await page.goto(psych403);
    const html = (await course?.text()) ?? "";
    expect(html).not.toContain("course-requisites");
    expect(html).not.toContain("/prerequisites");
  });

  test("open from the course page's section and say they're not official", async ({
    page,
  }) => {
    await turnOn(page, "prerequisites");
    await page.goto(psych403);
    const section = page.locator("[data-course-requisites]");
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(
      "Requisites",
    );
    await expect(section).toContainText("PSYCH 202");
    await section.locator("[data-course-requisites-all]").click();
    await expect(page).toHaveURL(psych403Prerequisites);
    await expect(page.locator("h1")).toHaveText("Requisites for PSYCH 403");
    // The breadcrumb leads back, and one Back returns to the course page.
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toContainText("PSYCH 403");
    await page.goBack();
    await expect(page).toHaveURL(psych403);
    await page.goForward();
    await breadcrumb.getByRole("link", { name: "PSYCH 403" }).click();
    await expect(page).toHaveURL(psych403);
    await page.goBack();
    await expect(page.locator("[data-prereq-notice]")).toHaveText(
      "Not official. Check UW-Madison's course catalog (the Guide) and your Degree Audit (DARS) before you enroll.",
    );
    await expect(
      page.getByRole("link", { name: "academic advisor" }),
    ).toHaveAttribute("href", "https://advising.wisc.edu/find-an-advisor/");
    // The Guide's own words, always shown, under the heading.
    await expect(page.locator("[data-guide-wording] blockquote")).toBeVisible();
    // The short URL works too, as for course pages, and a wrong title
    // moves to the right one.
    const short = await page.goto("/courses/nzbq/prerequisites");
    expect(short?.status()).toBe(200);
    await page.goto("/courses/nzbq/wrong-title/prerequisites");
    await expect(page).toHaveURL(psych403Prerequisites);
    // A course with no course links has no page, but its course page still
    // quotes the Guide.
    const none = await page.goto("/courses/gxsj/prerequisites");
    expect(none?.status()).toBe(404);
    await page.goto("/courses/gxsj");
    await expect(section.locator("blockquote")).toContainText(
      "(COMP SCI 367 or 400), or graduate/professional standing",
    );
    await expect(section.locator("[data-course-requisites-all]")).toHaveCount(
      0,
    );
  });

  test("show the first box and row on a phone's first screen", async ({
    page,
  }) => {
    await turnOn(page, "prerequisites");
    await page.setViewportSize({ width: 375, height: 812 });
    for (const path of ["/courses/pmlx/prerequisites", psych403Prerequisites]) {
      await page.goto(path);
      const row = page.locator("[data-prereq-before] [data-prereq-card]");
      const box = await row.first().boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        812,
      );
    }
  });

  test("checks boxes in the browser and keeps them", async ({ page }) => {
    await turnOn(page, "prerequisites");
    await page.goto(psych403Prerequisites);
    await hydrated(page);
    const result = page.locator("[data-prereq-result]");
    // Nothing checked: the hint, no Clear and no result.
    await expect(page.locator("[data-prereq-before]")).toContainText(
      "Check what you've taken, are taking now, or have AP or transfer credit for",
    );
    await expect(page.getByRole("button", { name: "Clear" })).toHaveCount(0);
    await expect(result).toBeEmpty();

    // A check is worked out here, with no request, and doesn't navigate.
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    const box = page.getByRole("checkbox", { name: "PSYCH 202" });
    await box.check();
    await expect(page).toHaveURL(psych403Prerequisites);
    await expect(result).toContainText(
      "Based on what you checked, you've met the requisites.",
    );
    await expect(page.locator(".pq-result-notice p")).toHaveText(
      "This only counts the courses you checked here. Your Degree Audit (DARS) has your real record.",
    );
    await expect(
      page.locator("[data-prereq-before] [data-prereq-card='PSYCH 202']"),
    ).toHaveClass(/is-taken/);
    expect(requests).toEqual([]);
    expect(
      await page.evaluate((key) => localStorage.getItem(key), storageKey),
    ).toMatch(/^\["course:[a-z]+"\]$/);

    // Another tab sees it, and it's there after a reload.
    const other = await page.context().newPage();
    await other.goto(psych403Prerequisites);
    await hydrated(other);
    await expect(other.locator("[data-prereq-result]")).toContainText(
      "you've met the requisites",
    );
    await page.reload();
    await hydrated(page);
    await expect(box).toBeChecked();

    // Clear says how many of this page's rows are checked and takes them
    // back, in both tabs.
    await page.getByRole("button", { name: "Clear (1)", exact: true }).click();
    await expect(result).toBeEmpty();
    await expect(other.locator("[data-prereq-result]")).toBeEmpty();
  });

  test("Clear counts and removes only this page's checks", async ({ page }) => {
    await turnOn(page, "prerequisites");
    await page.goto(psych403Prerequisites);
    // Checks from other courses' pages share the same storage.
    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify(["course:elsewhere1", "course:elsewhere2"]),
      );
    }, storageKey);
    await page.reload();
    await hydrated(page);
    const clear = page.getByRole("button", { name: /^Clear \(\d+\)$/ });
    await expect(clear).toHaveCount(0);

    await page.getByRole("checkbox", { name: "PSYCH 202" }).check();
    await expect(clear).toHaveText("Clear (1)");
    await clear.click();
    await expect(clear).toHaveCount(0);
    const kept: unknown = JSON.parse(
      (await page.evaluate((key) => localStorage.getItem(key), storageKey)) ??
        "[]",
    );
    expect(kept).toEqual(["course:elsewhere1", "course:elsewhere2"]);

    // MATH 340's own tick, made on a page that lists it, is not a row on
    // MATH 340's page, nor is a condition only a later course names (COMP
    // SCI 566's graduate standing).
    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify(["course:gmup", "standing:graduate-professional"]),
      );
    }, storageKey);
    await page.goto("/courses/gmup/prerequisites");
    await hydrated(page);
    await expect(clear).toHaveCount(0);
  });

  test("let a student uncheck a course that keeps them out, where the warning says so", async ({
    page,
  }) => {
    await turnOn(page, "prerequisites");
    await page.goto("/courses/gmup/prerequisites");
    // MATH 341, checked on another page, keeps a student out of MATH 340.
    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify(["listing:MATH 341", "listing:MATH 222"]),
      );
    }, storageKey);
    await page.reload();
    await hydrated(page);
    const exclusions = page.locator("[data-prereq-exclusions]");
    await expect(exclusions).toContainText(
      "You checked MATH 341 as taken, so you can't also take this course for credit.",
    );
    const uncheck = page.getByRole("button", { name: "Uncheck MATH 341" });
    // Said once, in the box above the lists; the result points to it.
    await expect(uncheck).toHaveCount(1);
    await expect(page.locator("[data-prereq-result]")).toHaveText(
      "You checked a course that rules this one out. See the note above.",
    );
    await page.getByRole("link", { name: "See the note above." }).click();
    await expect(exclusions).toBeFocused();
    await uncheck.focus();
    await page.keyboard.press("Enter");
    await expect(uncheck).toHaveCount(0);
    await expect(page.getByText("You checked MATH 341")).toHaveCount(0);
    await expect(exclusions).toBeFocused();
    await expect(exclusions.getByRole("status")).toHaveText(
      "MATH 341 is no longer checked as taken.",
    );
    // Only that check goes, everywhere: MATH 222 stays checked.
    const kept: unknown = JSON.parse(
      (await page.evaluate((key) => localStorage.getItem(key), storageKey)) ??
        "[]",
    );
    expect(kept).toEqual(["listing:MATH 222"]);
    await expect(
      page.getByRole("checkbox", { name: /MATH 222/ }),
    ).toBeChecked();
  });

  test("follow the course route a student has checked", async ({ page }) => {
    // COMP SCI 566 needs COMP SCI 400, a math course and a statistics
    // course, or graduate/professional standing. With only MATH 340
    // checked, the student is on the course route, so the standing is only
    // named as another way.
    await turnOn(page, "prerequisites");
    await page.goto("/courses/pmlx/prerequisites");
    await hydrated(page);
    await page.getByRole("checkbox", { name: "MATH 340" }).check();
    const result = page.locator("[data-prereq-result]");
    await expect(result).toContainText(
      "You still need 2 more, one from each group.",
    );
    const details = page.locator("[data-prereq-result-details]");
    const groups = details.locator("[data-prereq-needed]");
    await expect(groups).toHaveCount(2);
    await expect(groups.nth(0)).toContainText("COMP SCI 400");
    await expect(groups.nth(1)).toContainText("STAT 311");
    await expect(details.locator(".pq-needed")).not.toContainText("standing");
    await expect(details.locator(".pq-other-ways")).toContainText(
      /Or instead:.*standing/,
    );
    // The standing is its own small box, headed as the Guide's "or" reads.
    await expect(page.locator("[data-prereq-instead]")).toContainText(
      "Or instead:",
    );
    await page.getByRole("checkbox", { name: "COMP SCI 400" }).check();
    await expect(groups).toHaveCount(1);
    await expect(result).toContainText("You still need 1 more.");
  });

  test("answer a check on the screen it's made on, and rest on the details", async ({
    page,
  }) => {
    await turnOn(page, "prerequisites");
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/courses/pmlx/prerequisites");
    await hydrated(page);
    const box = page.locator("[data-prereq-before] input").first();
    const result = page.locator("[data-prereq-result]");
    const details = page.locator("[data-prereq-result-details]");
    await box.check();
    await expect(result).toBeInViewport({ ratio: 1 });
    await expect(details).not.toBeInViewport();
    // Keyboard focus is never under the line.
    for (let index = 0; index < 5; index += 1) {
      await page.keyboard.press("Tab");
      const [focused, line] = await Promise.all([
        page.locator(":focus").boundingBox(),
        result.boundingBox(),
      ]);
      expect((focused?.y ?? 0) + (focused?.height ?? 0)).toBeLessThanOrEqual(
        line?.y ?? 0,
      );
    }
    await details.scrollIntoViewIfNeeded();
    const [line, below] = await Promise.all([
      result.boundingBox(),
      details.boundingBox(),
    ]);
    const gap = (below?.y ?? 0) - (line?.y ?? 0) - (line?.height ?? 0);
    expect(Math.abs(gap)).toBeLessThanOrEqual(1);
  });

  test("show a group one longer than its preview whole", async ({ page }) => {
    // COMP SCI 566's math group has five courses: a "Show 1 more" button
    // would take the room of the row it hides, so all five show.
    await turnOn(page, "prerequisites");
    await page.goto("/courses/pmlx/prerequisites");
    await hydrated(page);
    const before = page.locator("[data-prereq-before]");
    for (const listing of [
      "MATH 320",
      "MATH 340",
      "MATH 341",
      "MATH 345",
      "MATH 375",
    ]) {
      await expect(
        before.locator(`[data-prereq-card='${listing}']`),
      ).toBeVisible();
    }
    await expect(
      before.getByRole("button", { name: "Show 1 more" }),
    ).toHaveCount(0);
  });

  test("say No grades on a row for a course without any", async ({ page }) => {
    await turnOn(page, "prerequisites");
    await page.goto("/courses/pmlx/prerequisites");
    const row = page.locator(
      "[data-prereq-before] [data-prereq-card='MATH 320']",
    );
    await expect(row).toContainText("No grades");
    await expect(row.locator("svg.grade-spark")).toHaveCount(0);
    const graded = page.locator(
      "[data-prereq-before] [data-prereq-card='MATH 340']",
    );
    await expect(graded.locator("svg.grade-spark")).toBeVisible();
    await expect(graded).not.toContainText("No grades");
  });

  test("link down to the courses that list it, and Back returns there", async ({
    page,
  }) => {
    await turnOn(page, "prerequisites");
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/courses/gmup/prerequisites");
    await hydrated(page);
    const later = page.locator("[data-prereq-later]");
    // Both lists are on the page, one after the other.
    await expect(page.locator("[data-prereq-before]")).toBeVisible();
    await page.getByRole("link", { name: "Required for (3)" }).click();
    await expect(later.getByRole("heading", { level: 2 })).toBeInViewport();
    await expect(later.locator("[data-prereq-card]")).toHaveCount(3);
    const chem = later.getByRole("link", { name: "CHEM 361" });
    await chem.click();
    await expect(page).not.toHaveURL(/gmup/);
    await page.goBack();
    await expect(chem).toBeInViewport();
    // Each row says in words what else it needs, never a bare chip.
    const statuses = later.locator("[data-prereq-status]");
    await expect(statuses).toHaveCount(3);
    for (const status of await statuses.all()) {
      await expect(status).toHaveText(
        /^(Also requires .+|No other requisites|Its requisites: .+|See its page for its requisites)$/,
      );
    }
    await expect(later).toContainText(
      "We found 3 courses in 3 subjects that list MATH 340 as a requisite. Some requisites couldn't be read and may name it too.",
    );
  });

  test("a check doesn't move its checkbox, so a second tap undoes it", async ({
    page,
  }) => {
    await turnOn(page, "prerequisites");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/courses/pmlx/prerequisites");
    await hydrated(page);
    const box = page.locator("[data-prereq-before] input").first();
    const before = await box.boundingBox();
    if (before === null) {
      throw new Error("expected a checkbox");
    }
    const tap = () => page.mouse.click(before.x + 10, before.y + 10);
    await tap();
    await expect(box).toBeChecked();
    expect((await box.boundingBox())?.y).toBeCloseTo(before.y, 0);
    await tap();
    await expect(box).not.toBeChecked();
    await expect(page).toHaveURL(/pmlx/);
  });

  test("show both sides without JavaScript", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    await context.addCookies([
      { name: "mg_labs", value: "prerequisites", url: baseURL ?? "" },
    ]);
    const page = await context.newPage();
    const response = await page.goto(psych403Prerequisites);
    expect(response?.status()).toBe(200);
    await expect(page.locator("[data-prereq-before]")).toContainText(
      "PSYCH 202",
    );
    // Nothing offers a tap that would do nothing.
    await expect(
      page.locator("[data-prereq-before] input:visible"),
    ).toHaveCount(0);
    await expect(page.locator("[data-prereq-before] button")).toHaveCount(0);
    await context.close();
  });

  test("print every folded row without JavaScript", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    await context.addCookies([
      { name: "mg_labs", value: "majors_prerequisites", url: baseURL ?? "" },
    ]);
    const page = await context.newPage();
    for (const [path, row] of [
      ["/courses/pmlx/prerequisites", "details.pq-more [data-prereq-card]"],
      ["/majors/economics-ba", "details.more .line"],
    ] as const) {
      await page.goto(path);
      const folded = page.locator(row).first();
      await expect(folded).toBeHidden();
      await page.emulateMedia({ media: "print" });
      await expect(folded).toBeVisible();
      await page.emulateMedia({ media: "screen" });
    }
    await context.close();
  });
});

test.describe("where to start", { tag: "@journey:subject" }, () => {
  test("is absent from subject pages while off", async ({ page }) => {
    test.skip(!isLab("where-to-start"), "launched");
    const response = await page.goto("/subjects/600");
    expect((await response?.text()) ?? "").not.toContain("where-to-start");
  });

  test("narrows COMP SCI to its first courses, and Back returns to every course", async ({
    page,
  }) => {
    await turnOn(page, "where-to-start");
    await page.goto("/subjects/266");
    const list = page.locator("[data-where-to-start]");
    await expect(list).toHaveCount(0);
    await page.locator("[data-where-to-start-chip]").click();
    await expect(page).toHaveURL(/\?start=1#courses$/);
    await expect(
      list.getByRole("heading", { name: "No specific course needed first" }),
    ).toBeVisible();
    // Open with no course, and the subject's most taken introduction.
    await expect(
      list.locator(".course-card").filter({ hasText: "COMP SCI 252" }),
    ).toContainText("Requisites: None");
    // It needs other COMP SCI courses first.
    await expect(list).not.toContainText("COMP SCI 577");
    await page.goBack();
    await expect(list).toHaveCount(0);
    await expect(page.locator("#courses")).toContainText("COMP SCI 577");
  });

  // Every MATH course in the fixture needs another MATH course first.
  test("offers no chip where no course qualifies, and a shared link shows every course", async ({
    page,
  }) => {
    await turnOn(page, "where-to-start");
    for (const path of ["/subjects/600", "/subjects/600?start=1"]) {
      await page.goto(path);
      await expect(page.locator("#courses")).toContainText("MATH 340");
      await expect(page.locator("#courses")).toContainText("MATH 758");
      await expect(page.locator("[data-where-to-start-chip]")).toHaveCount(0);
      await expect(page.locator("[data-where-to-start]")).toHaveCount(0);
      await expect(
        page.getByText("Where to start", { exact: true }),
      ).toHaveCount(0);
    }
  });

  for (const labs of [false, true]) {
    test(`keeps the chart and the course list on a phone's first screen with Labs ${labs ? "on" : "off"}`, async ({
      page,
    }) => {
      if (labs) {
        await turnOn(page, "where-to-start");
      }
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto("/subjects/600");
      const chart = await page.locator("#grade-chart").boundingBox();
      expect(chart).not.toBeNull();
      expect((chart?.y ?? 0) + (chart?.height ?? Infinity)).toBeLessThanOrEqual(
        812,
      );
      // The course list follows the chart directly, with nothing between.
      const next = await page
        .locator("#overall-grades")
        .evaluate((section) => section.nextElementSibling?.id ?? "");
      expect(next).toBe("courses");
    });
  }
});
