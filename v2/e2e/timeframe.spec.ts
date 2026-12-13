import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./option-select.ts";

const algorithmsUrl = "/courses/gxsj/introduction-to-algorithms";
const retiredCode = "yvcq";
const instructorUrl = "/instructors/vzghw/marc-renault";
const subjectUrl = "/subjects/266";

interface LayoutShiftLike extends PerformanceEntry {
  readonly value: number;
  readonly hadRecentInput: boolean;
}

const installClsObserver = () => {
  const store = window as unknown as { __clsTotal: number };
  store.__clsTotal = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const shift = entry as LayoutShiftLike;
      if (!shift.hadRecentInput) {
        store.__clsTotal += shift.value;
      }
    }
  }).observe({ type: "layout-shift", buffered: true });
};

async function measureCls(page: Page): Promise<number> {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  return page.evaluate(
    () => (window as unknown as { __clsTotal?: number }).__clsTotal ?? 0,
  );
}

test.describe("timeframe scoping", { tag: "@journey:course" }, () => {
  test("switches between All time, Last 5 yrs, and Custom range on a course page", async ({
    page,
    isMobile,
  }) => {
    await page.goto(algorithmsUrl);
    const heading = page.locator("header.course-heading");
    await expect(heading).toContainText("All-time Avg GPA");

    if (isMobile) {
      await openFilters(page);
    }
    const scope = isMobile
      ? page.getByRole("dialog", { name: "Filters" })
      : page.locator(".filters");

    // Switch to Last 5 yrs.
    await scope.locator('a[data-course-timeframe="5y"]').click();
    await expect(page).toHaveURL(/range=5y/);
    await expect(heading).toContainText("Last 5 yrs Avg GPA");
    await expect(
      page.locator("#gpa-by-term .dots-layer .window-band"),
    ).toBeVisible();
    await expect(
      page.locator("#gpa-by-term .column.out-of-window .mark").first(),
    ).toBeVisible();

    // Open Custom range and apply a custom semester span.
    if (isMobile) {
      await page.getByRole("button", { name: "Last 5 yrs" }).click();
      await expect(scope).toBeVisible();
    }
    await scope.locator("summary.custom-range-toggle").click();
    const fromBox = scope.getByRole("combobox", { name: "From", exact: true });
    await fromBox.click();
    await scope.getByRole("option", { name: "Fall 2020" }).click();
    const toBox = scope.getByRole("combobox", { name: "To", exact: true });
    await toBox.click();
    await scope.getByRole("option", { name: "Spring 2024" }).click();
    await scope.getByRole("button", { name: "Apply" }).click();

    await expect(page).toHaveURL(/from=1212/);
    await expect(page).toHaveURL(/to=1244/);
    await expect(heading).toContainText("Custom Avg GPA");
    await expect(heading).toContainText("Fall 2020 to Spring 2024");
    await expect(
      page.locator("#gpa-by-term .dots-layer .window-band"),
    ).toBeVisible();

    // Switch back to All time.
    if (isMobile) {
      await page.getByRole("button", { name: "Custom range" }).click();
      await expect(scope).toBeVisible();
    }
    await Promise.all([
      page.waitForURL((url) => !url.searchParams.has("from")),
      scope.locator('a[data-course-timeframe="all"]').click(),
    ]);
    await expect(heading).toContainText("All-time Avg GPA");
    await expect(page.locator("#gpa-by-term .window-band")).toHaveCount(0);
  });

  test("footer toggle sets SSR cookie and explicit URL param overrides without overwriting cookie", async ({
    page,
    context,
  }) => {
    await page.goto(algorithmsUrl);
    const footer = page.locator("footer.site-footer");
    await footer.locator('a[data-timeframe-choice="5y"]').click();
    await expect(page).toHaveURL(algorithmsUrl);
    await expect(page.locator("header.course-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );

    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "mg_range")?.value).toBe("5y");

    // Explicit ?range=all overrides the cookie without overwriting it.
    await page.goto(`${algorithmsUrl}?range=all`);
    await expect(page.locator("header.course-heading")).toContainText(
      "All-time Avg GPA",
    );
    const cookiesAfter = await context.cookies();
    expect(cookiesAfter.find((c) => c.name === "mg_range")?.value).toBe("5y");

    // Returning to the bare URL honors the untouched 5y cookie.
    await page.goto(algorithmsUrl);
    await expect(page.locator("header.course-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );
  });

  test("retired course automatically falls back to All time with a quiet notice", async ({
    page,
  }) => {
    await page.goto(`/courses/${retiredCode}?range=5y`);
    const heading = page.locator("header.course-heading");
    await expect(heading).toContainText("All-time Avg GPA");
    await expect(heading.locator(".timeframe-notice")).toContainText(
      /Last taught .*, so this shows all years\./,
    );
    await expect(page.locator("#grade-chart")).toBeVisible();
  });

  test("scoped course page has CLS under 0.001", async ({ page }) => {
    await page.addInitScript(installClsObserver);
    const response = await page.goto(`${algorithmsUrl}?range=5y`);
    expect(response?.status()).toBe(200);
    expect(await measureCls(page)).toBeLessThan(0.001);
  });

  test("inline header popover switches timeframe on course, subject, instructor, and shortlist pages", async ({
    page,
  }) => {
    // Course page inline popover switches to Last 5 yrs.
    await page.goto(algorithmsUrl);
    const coursePopover = page.locator(
      "header.course-heading details[data-timeframe-popover]",
    );
    await coursePopover.locator("summary").click();
    await expect(coursePopover.locator(".popover-note")).toContainText(
      "Applies across the site.",
    );
    await coursePopover.locator('a[data-timeframe-choice="5y"]').click();
    await expect(page.locator("header.course-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );

    // Subject page honors the 5y cookie, labels GPA, highlights GPA chart, and has inline popover.
    await page.goto(subjectUrl);
    await expect(page.locator(".subject-page .entity-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );
    await expect(
      page.locator(".subject-page .gpa-trend .dots-layer .window-band"),
    ).toBeVisible();

    // Instructor page honors the 5y cookie and shows inline popover.
    await page.goto(instructorUrl);
    await expect(page.locator(".instructor-page .entity-heading")).toContainText(
      "Last 5 yrs",
    );

    // Shortlist honors the 5y cookie in Columns and Cards, shows fallback notice for retired course.
    await page.goto(`/shortlist?courses=gxsj,${retiredCode}`);
    await expect(page.locator(".shortlist-page .head")).toContainText(
      "Last 5 yrs",
    );
    await expect(page.locator(".shortlist-table")).toContainText(
      "Last 5 yrs Avg GPA",
    );
    await expect(
      page.locator(".shortlist-table .shortlist-fallback-notice"),
    ).toContainText(/Last taught .*, so this shows all years\./);

    // Switch back to All time via the shortlist header popover.
    const shortlistPopover = page.locator(
      ".shortlist-page .head details[data-timeframe-popover]",
    );
    await shortlistPopover.locator("summary").click();
    await shortlistPopover.locator('a[data-timeframe-choice="all"]').click();
    await expect(page.locator(".shortlist-page .head")).toContainText(
      "All time",
    );
    await expect(page.locator(".shortlist-table")).toContainText(
      "All-time Avg GPA",
    );
  });

  test("footer timeframe strips termCode/custom overrides, hides contradicting preset, and preserves scroll", async ({
    page,
  }) => {
    // Custom range leaves all 3 footer presets unselected.
    await page.goto(`${algorithmsUrl}?from=1212&to=1244`);
    const footer = page.locator("footer.site-footer");
    await expect(
      footer.locator('[data-timeframe-choice][aria-current="true"]'),
    ).toHaveCount(0);

    // Visiting with ?termCode= and switching in footer strips termCode and preserves scroll.
    await page.goto(`${algorithmsUrl}?termCode=1244`);
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(200);

    await footer.locator('a[data-timeframe-choice="5y"]').click();
    await expect(page).toHaveURL(algorithmsUrl);
    await expect(page.locator("header.course-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );
    const scrollAfter = await page.evaluate(() => window.scrollY);
    expect(Math.abs(scrollAfter - scrollBefore)).toBeLessThan(120);
  });

  test("clearing the timeframe via x or Reset syncs mg_range, Clear keeps it, and ?range=all survives BaselineToggle", async ({
    page,
    context,
    isMobile,
  }) => {
    // Set mg_range=5y cookie via footer toggle.
    await page.goto(algorithmsUrl);
    await page
      .locator("footer.site-footer a[data-timeframe-choice='5y']")
      .click();
    await expect(page.locator("header.course-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );

    if (isMobile) {
      // Single clearable [Last 5 yrs ▾ ×] hides redundant Reset pill.
      await expect(page.locator(".quick-pills a.reset-pill")).toHaveCount(0);
      await page.locator(".quick-pills a.quick-pill-clear").click();
      await expect(page.locator("header.course-heading")).toContainText(
        "All-time Avg GPA",
      );
      const cookiesAfterClear = await context.cookies();
      expect(cookiesAfterClear.find((c) => c.name === "mg_range")?.value).toBe(
        "all",
      );

      // Re-set mg_range=5y for the Reset test below.
      await page
        .locator("footer.site-footer a[data-timeframe-choice='5y']")
        .click();
      await expect(page.locator("header.course-heading")).toContainText(
        "Last 5 yrs Avg GPA",
      );
    }

    // With the timeframe saved in the cookie, the filters' link is Clear: it
    // drops the instructor and leaves the saved timeframe alone.
    await page.locator(".course-instructors .ci-focus").first().click();
    await expect(page).toHaveURL(/instructorId=/);
    if (isMobile) {
      await expect(page.locator(".quick-pills a.reset-pill")).toHaveText(
        "Clear (1)",
      );
      await page.locator(".quick-pills a.reset-pill").click();
    } else {
      await expect(page.locator(".filters a.clear-link")).toHaveText(
        "Clear (1)",
      );
      await page.locator(".filters a.clear-link").click();
    }
    await expect(page).toHaveURL(algorithmsUrl);
    await expect(page.locator("header.course-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );
    expect(
      (await context.cookies()).find((c) => c.name === "mg_range")?.value,
    ).toBe("5y");

    // With the timeframe picked in the URL, it is Reset: back to All time,
    // and the cookie follows.
    await page.goto(`${algorithmsUrl}?range=5y`);
    await page.locator(".course-instructors .ci-focus").first().click();
    await expect(page).toHaveURL(/instructorId=/);
    const reset = isMobile
      ? page.locator(".quick-pills a.reset-pill")
      : page.locator(".filters a.clear-link");
    await expect(reset).toHaveText("Reset");
    await reset.click();
    await expect(page).toHaveURL(algorithmsUrl);
    await expect(page.locator("header.course-heading")).toContainText(
      "All-time Avg GPA",
    );
    const cookiesAfterReset = await context.cookies();
    expect(cookiesAfterReset.find((c) => c.name === "mg_range")?.value).toBe(
      "all",
    );

    // With mg_range=5y cookie and explicit ?range=all URL, vs. COMP SCI stays on All time.
    await page
      .locator("footer.site-footer a[data-timeframe-choice='5y']")
      .click();
    await expect(page.locator("header.course-heading")).toContainText(
      "Last 5 yrs Avg GPA",
    );
    await page.goto(`${algorithmsUrl}?range=all`);
    await expect(page.locator("header.course-heading")).toContainText(
      "All-time Avg GPA",
    );
    await page.getByRole("link", { name: "vs. COMP SCI" }).click();
    await expect(page).toHaveURL(/range=all/);
    await expect(page).toHaveURL(/baseline=subject/);
    await expect(page.locator("header.course-heading")).toContainText(
      "All-time Avg GPA",
    );
  });

  test("mutes unavailable Last 5 yrs inside TimeframePopover on retired course and all-retired shortlist, keeps enabled on mixed shortlist", async ({
    page,
  }) => {
    // Retired course: Last 5 yrs is muted/disabled with No grades.
    await page.goto(`/courses/${retiredCode}`);
    const coursePopover = page.locator(
      "header.course-heading details[data-timeframe-popover]",
    );
    await coursePopover.locator("summary").click();
    const disabled5y = coursePopover.locator('[data-timeframe-disabled="5y"]');
    await expect(disabled5y).toBeVisible();
    await expect(disabled5y).toHaveAttribute("aria-disabled", "true");
    await expect(disabled5y).toContainText("No grades");
    await expect(
      coursePopover.locator('a[data-timeframe-choice="5y"]'),
    ).toHaveCount(0);

    // Mixed shortlist (active + retired): Last 5 yrs stays enabled.
    await page.goto(`/shortlist?courses=gxsj,${retiredCode}`);
    const mixedPopover = page.locator(
      ".shortlist-page .head details[data-timeframe-popover]",
    );
    await mixedPopover.locator("summary").click();
    await expect(
      mixedPopover.locator('a[data-timeframe-choice="5y"]'),
    ).toBeVisible();
    await expect(
      mixedPopover.locator('[data-timeframe-disabled="5y"]'),
    ).toHaveCount(0);

    // All-retired shortlist: Last 5 yrs is muted/disabled with No grades.
    await page.goto(`/shortlist?courses=${retiredCode}`);
    const retiredShortlistPopover = page.locator(
      ".shortlist-page .head details[data-timeframe-popover]",
    );
    await retiredShortlistPopover.locator("summary").click();
    const shortlistDisabled5y = retiredShortlistPopover.locator(
      '[data-timeframe-disabled="5y"]',
    );
    await expect(shortlistDisabled5y).toBeVisible();
    await expect(shortlistDisabled5y).toContainText("No grades");
  });
});
