import { expect, test, type Page } from "@playwright/test";

// The subject enrollment Labs experiment on subject pages. In the e2e
// fixture COMP SCI has counts every fall and spring since Fall 2006, and
// ASIAN has a few courses with terms it offered none.
const compSci = "/subjects/266/computer-sciences";
const asian = "/subjects/185";

async function turnOn(page: Page): Promise<void> {
  await page.goto("/labs");
  const row = page.locator("[data-flag='subject-enrollment']");
  await row.getByRole("button", { name: "Turn on" }).click();
  await expect(row).toHaveAttribute("data-flag-on", "");
}

test.describe("subject enrollment", { tag: "@journey:subject" }, () => {
  test("is absent from the subject page while off", async ({ page }) => {
    const response = await page.goto(compSci);
    const html = (await response?.text()) ?? "";
    expect(html).not.toContain("enrollment-history");
    await expect(page.locator("[data-enrollment-history]")).toHaveCount(0);
  });

  test("shows a chart of the subject's students each term below its courses", async ({
    page,
  }) => {
    await turnOn(page);
    await page.goto(compSci);
    const history = page.locator("[data-enrollment-history]");
    await expect(history).toHaveCount(1);
    // Below the grade chart, the course list and GPA by term.
    const below = async (selector: string) => {
      const box = await page.locator(selector).first().boundingBox();
      const shown = await history.boundingBox();
      expect(shown?.y ?? 0).toBeGreaterThan(box?.y ?? Infinity);
    };
    await below("#overall-grades");
    await below("#courses");
    await below("#gpa-by-term");

    // Shown directly under its one heading, with no toggle.
    await expect(history).toHaveJSProperty("tagName", "SECTION");
    await expect(history.locator(":scope > summary")).toHaveCount(0);
    await expect(history.getByRole("heading")).toHaveText(
      "Students enrolled each term",
    );
    await expect(history.locator(".eh-notes")).toContainText(
      "Students in this subject's courses each fall and spring, from the Registrar's Departmental Instructional Reports.",
    );
    await expect(history.locator(".eh-notes")).not.toContainText(
      "Instructional Reports start",
    );
    // Dots and Bars: no line joins terms, so the plot's only paths are the
    // two views' grids (docs/DESIGN.md, Charts).
    const plot = history.locator(".eh-plot svg");
    expect(await history.locator(".eh-mark").count()).toBeGreaterThan(20);
    expect(await plot.locator("rect.eh-bar").count()).toBeGreaterThan(20);
    await expect(plot.locator("path:not(.eh-grid)")).toHaveCount(0);
    await expect(plot.locator("path.eh-grid")).toHaveCount(2);
    await expect(plot.locator("polyline, line")).toHaveCount(0);

    // Each term cites the subject's own pages of its Instructional Report.
    const sources = history.locator(".source-attribution");
    await sources.locator(".citations-trigger").click();
    const spring = sources.locator("#enrollment-term-1264");
    await expect(spring).toContainText("Spring 2026");
    await expect(
      spring.getByRole("link", { name: "Instructional Report pp. 382–392" }),
    ).toHaveAttribute("href", "/sources/dir/1264.pdf#page=382");
    await expect(history.locator(".report-trigger")).toBeVisible();

    // It saves as a PNG named for the subject.
    const [png] = await Promise.all([
      page.waitForEvent("download"),
      history.getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(png.suggestedFilename()).toBe(
      "computer-sciences-students-enrolled.png",
    );

    // A term's tip has its count; the table lists the same terms.
    const column = history.locator(".eh-column").last();
    await column.hover();
    await expect(column.locator(".eh-tip")).toContainText(
      /^(Fall|Spring) \d{4}(, so far)?\d[\d,]* students? enrolled$/,
    );
    await page.mouse.move(0, 0);
    await history.getByRole("button", { name: "Table", exact: true }).click();
    const row = history.locator("tbody tr", {
      has: page.locator("th", { hasText: /^Spring 2026$/ }),
    });
    await expect(row.locator("td").first()).toHaveText(/^1,550/);
  });

  test("leaves a gap for a term with no courses offered", async ({ page }) => {
    await turnOn(page);
    await page.goto(asian);
    const history = page.locator("[data-enrollment-history]");
    await history.getByRole("button", { name: "Table", exact: true }).click();
    const row = history.locator("tbody tr", {
      has: page.locator("th", { hasText: /^Spring 2020$/ }),
    });
    await expect(row.locator("td").first()).toHaveText("No courses offered");
    // A gap draws no bar: fewer bars than terms.
    const bars = await history.locator("rect.eh-bar").count();
    const terms = await history.locator(".eh-column").count();
    expect(bars).toBeLessThan(terms);
  });
});

// The subject's main things, its name, GPA and grade chart, stay on the
// first screen and don't move when the experiment is on (docs/DESIGN.md,
// Redesign rule 2; Labs features sit below the core content).
test.describe("subject above the fold", { tag: "@journey:subject" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`the name, GPA and grade chart fit the first ${name} screen, with the enrollment chart on or off`, async ({
      browser,
      baseURL,
    }) => {
      async function tops(labs: string): Promise<number[]> {
        const context = await browser.newContext({
          viewport: { width, height },
        });
        if (labs !== "") {
          await context.addCookies([
            { name: "mg_labs", value: labs, url: baseURL ?? "" },
          ]);
        }
        const page = await context.newPage();
        await page.goto(`${compSci}?rollout=1`);
        await expect(page.locator("[data-enrollment-history]")).toHaveCount(
          labs === "" ? 0 : 1,
        );
        const boxes = await Promise.all(
          [
            page.getByRole("heading", { level: 1 }),
            page.locator(".entity-heading .gpa"),
            page.locator("#overall-grades figure.grade-chart").first(),
          ].map((locator) => locator.boundingBox()),
        );
        for (const box of boxes) {
          expect(box).not.toBeNull();
          expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
          expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
            height,
          );
        }
        const courses =
          (await page.locator("#courses h2").first().boundingBox())?.y ?? -1;
        await context.close();
        return [...boxes.map((box) => box?.y ?? -1), courses];
      }
      const off = await tops("");
      const on = await tops("subject-enrollment");
      for (const [index, y] of on.entries()) {
        expect(Math.abs(y - (off[index] ?? Infinity))).toBeLessThanOrEqual(4);
      }
    });
  }
});
