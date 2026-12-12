import { expect, test, type Page } from "@playwright/test";

// The prerequisites Labs experiment. In the fixture, PSYCH 403 needs PSYCH
// 202, and CHEM 361, COMP SCI 566 and MATH 467 each take MATH 340 as one
// option among others.
const psych403 = "/courses/nzbq/psychology-of-personality";
const psych403Prerequisites = `${psych403}/prerequisites`;
const storageKey = "madgrades.prereq-ticks.v1";

async function turnOn(page: Page, name: string): Promise<void> {
  await page.goto("/labs");
  const row = page.locator(`[data-flag='${name}']`);
  await row.getByRole("button", { name: "Turn on" }).click();
  await expect(row).toHaveAttribute("data-flag-on", "");
}

/** Waits until the checklist island has read the saved ticks. */
async function hydrated(page: Page): Promise<void> {
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
}

test.describe("prerequisites pages", { tag: "@journey:course" }, () => {
  test("are missing, and unlinked, while off", async ({ page }) => {
    const response = await page.goto(psych403Prerequisites);
    expect(response?.status()).toBe(404);
    const course = await page.goto(psych403);
    const html = (await course?.text()) ?? "";
    expect(html).not.toContain("prerequisites-link");
    expect(html).not.toContain("/prerequisites");
  });

  test("link from the course page and say they're not official", async ({
    page,
  }) => {
    await turnOn(page, "prerequisites");
    await page.goto(psych403);
    await page.locator("[data-prerequisites-link]").click();
    await expect(page).toHaveURL(psych403Prerequisites);
    await expect(page.locator("h1")).toContainText("Prerequisites");
    // One Back returns to the course page.
    await page.goBack();
    await expect(page).toHaveURL(psych403);
    await page.goForward();
    await expect(page.locator("[data-prereq-notice]")).toHaveText(
      "Not official. Check UW-Madison's course catalog (the Guide) and your Degree Audit (DARS) before you enroll.",
    );
    await expect(
      page.getByRole("link", { name: "academic advisor" }),
    ).toHaveAttribute("href", "https://advising.wisc.edu/find-an-advisor/");
    await expect(
      page.getByRole("link", { name: "Degree Audit (DARS)" }).first(),
    ).toHaveAttribute("href", "https://registrar.wisc.edu/dars/");
    // The short URL works too, as for course pages, and a wrong title
    // moves to the right one.
    const short = await page.goto("/courses/nzbq/prerequisites");
    expect(short?.status()).toBe(200);
    await page.goto("/courses/nzbq/wrong-title/prerequisites");
    await expect(page).toHaveURL(psych403Prerequisites);
    // A course with no course links has no page.
    const none = await page.goto("/courses/gxsj/prerequisites");
    expect(none?.status()).toBe(404);
  });

  test("show the first course card on a phone's first screen", async ({
    page,
  }) => {
    // COMP SCI 566's requirement opens with a box of alternative routes, so
    // the notice and counts above it must stay short.
    await turnOn(page, "prerequisites");
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/courses/pmlx/prerequisites");
    const card = page.locator("[data-prereq-before] [data-prereq-card]");
    const box = await card.first().locator(".pq-top").boundingBox();
    expect(box).not.toBeNull();
    expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(812);
  });

  test("checks taps in the browser and keeps them", async ({ page }) => {
    await turnOn(page, "prerequisites");
    await page.goto(psych403Prerequisites);
    await hydrated(page);
    const result = page.locator("[data-prereq-result]");
    await expect(result).toContainText("Tap the courses you've taken");

    // A tap is checked here, with no request.
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    // A tap anywhere on the card but its code, which links to the course.
    const card = page.locator(
      "[data-prereq-before] [data-prereq-card='PSYCH 202']",
    );
    await card.locator(".pq-title").click();
    await expect(result).toContainText(
      "Requirement met, based on what you checked",
    );
    await expect(page.locator("[data-prereq-before]")).toContainText(
      "Based only on what you tapped.",
    );
    expect(requests).toEqual([]);
    expect(
      await page.evaluate((key) => localStorage.getItem(key), storageKey),
    ).toMatch(/^\["course:[a-z]+"\]$/);

    // Another tab sees it, and it's there after a reload.
    const other = await page.context().newPage();
    await other.goto(psych403Prerequisites);
    await hydrated(other);
    await expect(other.locator("[data-prereq-result]")).toContainText(
      "Requirement met",
    );
    await page.reload();
    await hydrated(page);
    await expect(
      page.getByRole("checkbox", { name: "PSYCH 202" }),
    ).toBeChecked();

    // Clear takes it back, in both tabs.
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(result).toContainText("Tap the courses you've taken");
    await expect(other.locator("[data-prereq-result]")).toContainText(
      "Tap the courses you've taken",
    );
  });

  test("follow the course route a student has ticked in", async ({ page }) => {
    // COMP SCI 566 needs COMP SCI 400, a math course and a statistics
    // course, or graduate/professional standing. With only MATH 340 ticked,
    // the standing is one open group to the courses' two, but the student
    // is on the course route, so the standing is only named as another way.
    await turnOn(page, "prerequisites");
    await page.goto("/courses/pmlx/prerequisites");
    await hydrated(page);
    await page
      .locator("[data-prereq-before] [data-prereq-card='MATH 340'] .pq-title")
      .click();
    const result = page.locator("[data-prereq-result]");
    await expect(result).toContainText("Still needed: one from each group");
    // Each group in its own labelled box, so a long group wrapping onto
    // several rows on a phone still reads as one group.
    const groups = result.locator("[data-prereq-needed]");
    await expect(groups).toHaveCount(2);
    await expect(groups.nth(0)).toContainText("This course");
    await expect(groups.nth(0)).toContainText("COMP SCI 400");
    await expect(groups.nth(1)).toContainText("One of these courses");
    await expect(groups.nth(1)).toContainText("STAT 311");
    const needed = result.locator(".pq-needed");
    await expect(needed).not.toContainText("standing");
    await expect(result.locator(".is-other-ways")).toContainText(
      /Or instead:.*standing/,
    );
    // One line under the result; the full notice is at the top.
    await expect(page.locator(".pq-result-notice")).toHaveText(
      "Based only on what you tapped. Check your Degree Audit (DARS) before you enroll.",
    );
    // With one group left, the heading needs no "one from each group".
    await page
      .locator("[data-prereq-before] [data-prereq-card='COMP SCI 400']")
      .click();
    await expect(groups).toHaveCount(1);
    await expect(result.locator(".pq-result-line").first()).toHaveText(
      "Still needed",
    );
  });

  test("show a group one longer than its preview whole", async ({ page }) => {
    // COMP SCI 566's math group has five courses: a "Show 1 more" button
    // would take the room of the card it hides, so all five show.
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

  test("say No grades on a card for a course without any", async ({ page }) => {
    await turnOn(page, "prerequisites");
    await page.goto("/courses/pmlx/prerequisites");
    const card = page.locator(
      "[data-prereq-before] [data-prereq-card='MATH 320']",
    );
    await expect(card).toContainText("No grades");
    await expect(card.locator("svg")).toHaveCount(0);
    // A course with grades draws its chart instead.
    const graded = page.locator(
      "[data-prereq-before] [data-prereq-card='MATH 340']",
    );
    await expect(graded.locator("svg.gc")).toBeVisible();
    await expect(graded).not.toContainText("No grades");
  });

  test("keep a ticked card's tint while it's hovered", async ({ page }) => {
    // No color transition, so each reading is the settled color.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await turnOn(page, "prerequisites");
    await page.goto(psych403Prerequisites);
    await hydrated(page);
    const card = page.locator(
      "[data-prereq-before] [data-prereq-card='PSYCH 202']",
    );
    const background = () =>
      card.evaluate((element) => getComputedStyle(element).backgroundColor);
    const untaken = await background();
    // The tap leaves the pointer over the card, as on a touch screen.
    await card.locator(".pq-title").click();
    await expect(card).toHaveClass(/is-taken/);
    await card.hover();
    const taken = await background();
    expect(taken).not.toBe(untaken);
    await page.mouse.move(0, 0);
    expect(await background()).toBe(taken);
  });

  test("list the courses a course leads to", async ({ page }) => {
    await turnOn(page, "prerequisites");
    await page.goto("/courses/gmup/prerequisites");
    const later = page.locator("[data-prereq-later]");
    await expect(later.locator("[data-prereq-card]")).toHaveCount(3);
    await expect(later).toContainText("CHEM 361");
    await expect(later).toContainText("One option");
  });

  test("show the requirement without JavaScript", async ({
    browser,
    baseURL,
  }) => {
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
    await expect(page.locator("[data-prereq-result]")).toBeHidden();
    await context.close();
  });
});

test.describe("where to start", { tag: "@journey:subject" }, () => {
  test("is absent from subject pages while off", async ({ page }) => {
    const response = await page.goto("/subjects/600");
    expect((await response?.text()) ?? "").not.toContain("where-to-start");
  });

  test("suggests courses later courses build on", async ({ page }) => {
    await turnOn(page, "where-to-start");
    await page.goto("/subjects/600");
    const section = page.locator("[data-where-to-start]");
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(
      "Where to start",
    );
    await expect(section).toContainText("MATH 340");
    await expect(section).toContainText(
      "3 later courses build on it, in 3 subjects",
    );
    // MATH 758 needs graduate/professional standing: never a place to start.
    await expect(section).not.toContainText("MATH 758");
    // How it's counted, behind a fold, and where it comes from.
    const method = section.locator("[data-where-to-start-method]");
    await expect(method).not.toHaveAttribute("open");
    await method.locator("summary").click();
    await expect(method).toContainText("each of them is counted");
    await expect(section).toContainText("Report a data issue");
    // PSYCH 202 leads to only one course, too few to suggest.
    await page.goto("/subjects/820");
    await expect(page.locator("[data-where-to-start]")).toContainText(
      "No course in this subject both needs no other course first and has several later courses that build on it.",
    );
    // The intro describes a list, so it's gone when there is none.
    await expect(page.locator("[data-where-to-start]")).not.toContainText(
      "These courses",
    );
  });
});
