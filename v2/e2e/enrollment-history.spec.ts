import { expect, test } from "@playwright/test";

// The enrollment history on a course page (introduction to algorithms,
// which the fixture has for most terms since Fall 2006).
const course = "/courses/gxsj/introduction-to-algorithms";

test.describe("enrollment history", { tag: "@journey:course" }, () => {
  test("shows a chart of students each term below the grades", async ({
    page,
  }) => {
    await page.goto(course);
    const history = page.locator("[data-enrollment-history]");
    // Shown directly, like every section below the chart: no toggle.
    await expect(history.locator(":scope > summary")).toHaveCount(0);
    const grades = await page.locator("#grade-chart").boundingBox();
    const shown = await history.boundingBox();
    expect(shown?.y ?? 0).toBeGreaterThan(grades?.y ?? Infinity);
    await expect(history.locator(".eh-chart")).toBeVisible();
    await expect(history.getByRole("heading")).toHaveText(
      "Students enrolled each term",
    );
    // GPA by term's views, Dots first: one dot per counted term on an axis
    // zoomed to the counts, and no line joining them. The plot's only
    // paths are the two views' grids (docs/DESIGN.md, Charts).
    const plot = history.locator(".eh-plot svg");
    const dots = history.getByRole("button", { name: "Dots", exact: true });
    const bars = history.getByRole("button", { name: "Bars", exact: true });
    await expect(dots).toHaveAttribute("aria-pressed", "true");
    await expect(bars).toHaveAttribute("aria-pressed", "false");
    const marks = history.locator(".eh-mark");
    expect(await marks.count()).toBeGreaterThan(10);
    await expect(marks.first()).toBeVisible();
    await expect(plot.locator("rect.eh-bar").first()).toBeHidden();
    await expect(history.locator(".eh-dots-ticks")).toBeVisible();
    await expect(history.locator(".eh-bars-ticks")).toBeHidden();
    await expect(plot.locator("path:not(.eh-grid)")).toHaveCount(0);
    await expect(plot.locator("polyline, line")).toHaveCount(0);
    // A dot is GPA by term's: a filled circle, about 10px across.
    const dot = await marks.first().evaluate((mark) => {
      const style = getComputedStyle(mark);
      return {
        radius: style.borderTopLeftRadius,
        width: mark.getBoundingClientRect().width,
      };
    });
    expect(dot.radius).toBe("50%");
    expect(dot.width).toBeGreaterThan(8);
    expect(dot.width).toBeLessThan(13);

    // Bars: one per counted term, on an axis from 0.
    await bars.click();
    await expect(bars).toHaveAttribute("aria-pressed", "true");
    expect(await plot.locator("rect.eh-bar").count()).toBe(await marks.count());
    await expect(plot.locator("rect.eh-bar").first()).toBeVisible();
    await expect(marks.first()).toBeHidden();
    await expect(history.locator(".eh-bars-ticks span").first()).toHaveText(
      "0",
    );
    await dots.click();
    await expect(marks.first()).toBeVisible();

    // Its sources come through the grade charts' component: one row per
    // counted term, each citing its Instructional Report page, opened
    // through the site's PDF proxy, with a data issue report.
    const sources = history.locator(".source-attribution");
    await expect(sources.locator(".citations-trigger")).toContainText(
      /\d+ semester reports/,
    );
    await expect(history.locator(".report-trigger")).toBeVisible();
    await sources.locator(".citations-trigger").click();
    const spring = sources.locator("#enrollment-term-1264");
    await expect(spring).toContainText("Spring 2026");
    await expect(
      spring.getByRole("link", { name: "Instructional Report pp. 391–392" }),
    ).toHaveAttribute("href", "/sources/dir/1264.pdf#page=391");
    await expect(spring.locator("[data-term-report]")).toHaveAttribute(
      "data-pages",
      "pp. 391–392",
    );
    for (const href of await sources
      .locator(".citation-links > a[href^='/sources/']")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")))) {
      expect(href).toMatch(/^\/sources\/dir\/\d{4}\.pdf#page=\d+$/);
    }

    // A term's tip says its name and how many students enrolled.
    const column = history.locator(".eh-column").last();
    await column.hover();
    await expect(column.locator(".eh-tip")).toBeVisible();
    await expect(column.locator(".eh-tip")).toContainText(
      /^(Fall|Spring) \d{4}(, so far)?(\d[\d,]* students? enrolled|Not offered|No count in the report)$/,
    );

    // Arrow keys move between terms, each tip naming its term. The pointer
    // wins over focus, so it leaves the chart first.
    await page.mouse.move(0, 0);
    const first = history.locator(".eh-column").first();
    await first.focus();
    await expect(first.locator(".eh-tip")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    const second = history.locator(".eh-column").nth(1);
    await expect(second).toBeFocused();
    await expect(second.locator(".eh-tip")).toBeVisible();

    // It saves as a PNG, as the grade charts do.
    const [png] = await Promise.all([
      page.waitForEvent("download"),
      history.getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(png.suggestedFilename()).toBe("comp-sci-577-students-enrolled.png");

    // The table view lists the same terms; a count's § jumps to its row
    // in the citation list, and its source cell opens the same page.
    await history.getByRole("button", { name: "Table" }).click();
    await expect(history.locator("table tbody tr").first()).toBeVisible();
    const row = history.locator("tbody tr", {
      has: page.locator("th", { hasText: /^Spring 2026$/ }),
    });
    await expect(
      row.getByRole("link", { name: "Instructional Report pp. 391–392" }),
    ).toHaveAttribute("href", "/sources/dir/1264.pdf#page=391");
    await row.getByRole("link", { name: "View Spring 2026's sources" }).click();
    await expect(page).toHaveURL(/#enrollment-term-1264$/);
    await expect(spring).toBeInViewport();
  });

  // On a short range (introduction to computer vision: Fall 2025, Spring
  // 2026 not offered, Fall 2026 in progress) and a long one. At 768px the
  // filters beside the chart leave it narrower than on a phone, and Spanish
  // has the longest term names.
  for (const [width, lang] of [
    [320, "en"],
    [360, "en"],
    [390, "en"],
    [390, "es"],
    [768, "en"],
    [768, "es"],
    [900, "es"],
  ] as const) {
    test(`keeps x-axis names apart at ${String(width)}px in ${lang}`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "lang", value: lang, url: baseURL ?? "" },
      ]);
      await page.setViewportSize({ width, height: 844 });
      for (const path of [
        "/courses/pmlx/introduction-to-computer-vision",
        course,
      ]) {
        await page.goto(path);
        const boxes = await page
          .locator("[data-enrollment-history] .eh-x-ticks span:visible")
          .evaluateAll((spans) =>
            spans.map((span) => {
              const box = span.getBoundingClientRect();
              return { left: box.left, right: box.right };
            }),
          );
        expect(boxes.length).toBeGreaterThanOrEqual(2);
        for (let i = 1; i < boxes.length; i++) {
          expect(boxes[i]?.left ?? 0).toBeGreaterThan(
            (boxes[i - 1]?.right ?? Infinity) + 4,
          );
        }
      }
    });
  }
});
