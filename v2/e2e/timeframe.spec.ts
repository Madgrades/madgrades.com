import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./option-select.ts";

const algorithmsUrl = "/courses/gxsj/introduction-to-algorithms";
const retiredCode = "yvcq";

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
    await expect(page.locator("#gpa-by-term .window-band").first()).toBeVisible();
    await expect(
      page.locator("#gpa-by-term .bar-gpa.out-of-window").first(),
    ).toBeVisible();

    // Open Custom range and apply a custom semester span.
    if (isMobile) {
      await page.getByRole("button", { name: "Last 5 yrs" }).click();
      await expect(scope).toBeVisible();
    }
    await scope.locator("summary.custom-range-toggle").click();
    await scope.locator('select[name="from"]').selectOption("1212");
    await scope.locator('select[name="to"]').selectOption("1244");
    await scope.getByRole("button", { name: "Apply" }).click();

    await expect(page).toHaveURL(/from=1212/);
    await expect(page).toHaveURL(/to=1244/);
    await expect(heading).toContainText("Custom Avg GPA");
    await expect(heading).toContainText("Fall 2020 to Spring 2024");
    await expect(page.locator("#gpa-by-term .window-band").first()).toBeVisible();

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
      /Last taught .* · showing all time/,
    );
    await expect(page.locator("#grade-chart")).toBeVisible();
  });

  test("scoped course page has CLS under 0.001", async ({ page }) => {
    await page.addInitScript(installClsObserver);
    const response = await page.goto(`${algorithmsUrl}?range=5y`);
    expect(response?.status()).toBe(200);
    expect(await measureCls(page)).toBeLessThan(0.001);
  });
});
