import { expect, test } from "@playwright/test";
import { pick, picker } from "./option-select.ts";

/**
 * COMP SCI 577's code, its URL, its v2 UUID and a v1 UUID it replaced. Every
 * course here is in the e2e fixture (e2e/fixture/), with its release IDs.
 */
const algorithms = "gxsj";
const algorithmsUrl = "/courses/gxsj/introduction-to-algorithms";
const algorithmsUuid = "641b1ff9-9047-3bfe-ada1-1cb95eb9c07a";
const legacyAlgorithms = "1f36cc02-0eee-3fcf-be09-1ad17aecf83c";
const linearAlgebra = "gmup";

test.describe("course", { tag: "@journey:course" }, () => {
  test("shows the grade chart, the GPA over time and the range", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Introduction to Algorithms",
    );
    await expect(page.locator("#grade-chart")).toBeVisible();
    await expect(page.locator(".gpa-chart")).toBeVisible();
    await expect(page.getByText(/^Fall 1996 to /).first()).toBeVisible();
    await expect(page).toHaveTitle(/Introduction to Algorithms/);
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description).toContain("COMP SCI 577");
  });

  test("draws every shared chart part it references", async ({ page }) => {
    // Instructor tiles' axes are defined once and drawn with <use>
    // (docs/PERFORMANCE.md, "Page weight"); a reference to nothing would
    // draw nothing, before or after "Show all" loads the remaining tiles.
    await page.goto("/courses/ngri/introduction-to-psychology");
    const assertRefsResolved = async (minCount: number) => {
      await expect
        .poll(() =>
          page.evaluate(() => document.querySelectorAll("use").length),
        )
        .toBeGreaterThanOrEqual(minCount);
      const missing = await page.evaluate(() => {
        const hrefs = [...document.querySelectorAll("use")].map(
          (use) => use.getAttribute("href") ?? "",
        );
        return [...new Set(hrefs)].filter(
          (href) => document.querySelector(href) === null,
        );
      });
      expect(missing).toEqual([]);
    };

    await assertRefsResolved(6);
    await page
      .locator(".course-instructors")
      .getByText(/Show all \d+ instructors/)
      .click();
    await assertRefsResolved(101);
  });

  test("picking a semester puts termCode in the URL", async ({ page }) => {
    await page.goto(algorithmsUrl);
    await pick(picker(page, "Semesters"), "Fall 2024");
    await expect(page).toHaveURL(/termCode=1252/);
    await expect(
      page
        .getByText("Introduction to Algorithms: Fall 2024, all instructors")
        .first(),
    ).toBeVisible();
    // The headline is the filtered semester's GPA, named for it.
    const heading = page.locator("header.course-heading");
    await expect(heading.locator(".gpa-scope")).toHaveText("Fall 2024");
    await expect(heading).not.toContainText("All-time Avg GPA");
    await expect(heading).not.toContainText(/Fall 1996 to /);
  });

  test("instructor small multiples focus on tap and link names to profiles", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);
    const grid = page.locator(".course-instructors");
    await expect(grid).toBeVisible();
    await expect(grid.locator(".ci-tile:visible")).toHaveCount(6);
    await expect(grid.locator(".ci-tile:visible svg.ci-chart")).toHaveCount(6);

    // Tapping Marc Renault's tile focuses him beside the course.
    await grid
      .getByRole("link", { name: "Filter chart by MARC RENAULT" })
      .click();
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(
      page
        .getByText("Introduction to Algorithms: All semesters, MARC RENAULT")
        .first(),
    ).toBeVisible();
    await expect(
      grid.getByRole("link", {
        name: "Showing MARC RENAULT, clear chart filter",
      }),
    ).toHaveAttribute("aria-current", "true");

    // Tapping his name opens his instructor page.
    await grid.getByRole("link", { name: "MARC RENAULT", exact: true }).click();
    await expect(page).toHaveURL("/instructors/vzghw/marc-renault");
  });

  test("a v1 course ID redirects to the course", async ({ page }) => {
    const response = await page.request.get(`/courses/${legacyAlgorithms}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(algorithmsUrl);
  });

  test("a v2 course ID redirects to the course's code", async ({ page }) => {
    const response = await page.request.get(`/courses/${algorithmsUuid}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(algorithmsUrl);
  });

  test("the code alone is the canonical URL, and any other label moves", async ({
    page,
  }) => {
    const bare = await page.request.get(`/courses/${algorithms}`, {
      maxRedirects: 0,
    });
    expect(bare.status()).toBe(200);
    expect(await bare.text()).toContain(
      `<link rel="canonical" href="https://madgrades.com/courses/${algorithms}">`,
    );
    const old = await page.request.get(
      `/courses/${algorithms}/intro-to-algorithms?termCode=1252`,
      { maxRedirects: 0 },
    );
    expect(old.status()).toBe(301);
    expect(old.headers().location).toBe(`${algorithmsUrl}?termCode=1252`);
  });

  test("a listing goes to the course listed that way now", async ({ page }) => {
    const response = await page.request.get("/courses/comp-sci-577", {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe(algorithmsUrl);
  });

  test("an instructor's ID redirects to their code", async ({ page }) => {
    const response = await page.request.get("/instructors/0006043085", {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe("/instructors/vzghw/marc-renault");
  });

  test("text stuck to a course ID redirects to the course", async ({
    page,
  }) => {
    const response = await page.request.get(
      `/courses/${algorithmsUuid}%20Hey%20ever%20since..?termCode=1172`,
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(`${algorithmsUrl}?termCode=1172`);
  });

  test("compares two courses side by side via the instant search picker", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);
    // Before the picker's island listens, the link goes to the search page.
    await expect(
      page.locator("dialog#compare-picker[data-ready]"),
    ).toBeAttached();
    await page
      .getByRole("link", { name: "Compare with another course" })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Compare with COMP SCI 577",
    });
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole("combobox");
    await input.fill("linear algebra");
    const option = dialog
      .getByRole("option")
      .filter({ hasText: "Elementary Matrix and Linear Algebra" })
      .first();
    await expect(option).toBeVisible();
    await expect(option).toContainText("MATH 340");
    await expect(option.locator("svg.compare-picker-spark")).toBeVisible();
    await option.click();

    await expect(page).toHaveURL(
      new RegExp(`/courses/${algorithms}/.*\\?compareWith=${linearAlgebra}`),
    );
    await expect(
      page.getByRole("link", { name: "Swap courses" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open in shortlist" }),
    ).toHaveAttribute(
      "href",
      `/shortlist?courses=${algorithms}%2C${linearAlgebra}`,
    );
    await expect(
      page.getByRole("button", { name: "Copy comparison link" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Remove comparison" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Replace course" }),
    ).toHaveCount(2);

    // Swapping courses flips the primary and compared course in the URL.
    await page.getByRole("link", { name: "Swap courses" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/courses/${linearAlgebra}/.*\\?compareWith=${algorithms}`),
    );
    await page.getByRole("link", { name: "Swap courses" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/courses/${algorithms}/.*\\?compareWith=${linearAlgebra}`),
    );

    const legend = page.locator(".gpa-chart .legend");
    const plot = page.locator(".gpa-chart .plot");
    const xTicks = page.locator(".gpa-chart .x-ticks");
    await expect(legend).toBeVisible();
    const [legendBox, plotBox, xTicksBox] = await Promise.all([
      legend.boundingBox(),
      plot.boundingBox(),
      xTicks.boundingBox(),
    ]);
    expect(legendBox).not.toBeNull();
    expect(plotBox).not.toBeNull();
    expect(xTicksBox).not.toBeNull();
    if (legendBox && plotBox && xTicksBox) {
      expect(legendBox.y + legendBox.height).toBeLessThanOrEqual(plotBox.y + 1);
      expect(legendBox.y + legendBox.height).toBeLessThanOrEqual(xTicksBox.y);
    }

    // GPA by term defaults to Dots and switches cleanly between Bars and Table in compare view.
    const gpaCard = page.locator("#gpa-by-term");
    await expect(gpaCard).toHaveAttribute("data-view", "dots");
    await gpaCard.getByRole("button", { name: "Bars", exact: true }).click();
    await expect(gpaCard).not.toHaveAttribute("data-view");
    await gpaCard.getByRole("button", { name: "Table", exact: true }).click();
    await expect(gpaCard.locator("table")).toBeVisible();
    await gpaCard.getByRole("button", { name: "Dots", exact: true }).click();
    await expect(gpaCard).toHaveAttribute("data-view", "dots");

    await pick(picker(page, "Semesters").nth(1), "Fall 2025");
    await expect(page).toHaveURL(/course2TermCode=1262/);
    await expect(page).toHaveURL(new RegExp(`compareWith=${linearAlgebra}`));
  });

  test("searches and compares two courses on a phone without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(algorithmsUrl);
    await expect(
      page.locator("dialog#compare-picker[data-ready]"),
    ).toBeAttached();
    await page
      .getByRole("link", { name: "Compare with another course" })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Compare with COMP SCI 577",
    });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("combobox").fill("linear algebra");
    const option = dialog
      .getByRole("option")
      .filter({ hasText: "Elementary Matrix and Linear Algebra" })
      .first();
    await expect(option).toBeVisible();
    await option.click();

    await expect(page).toHaveURL(
      new RegExp(`/courses/${algorithms}/.*\\?compareWith=${linearAlgebra}`),
    );
    await expect(page.locator("#grade-chart")).toBeVisible();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test("switches GPA by term between Dots, Bars, and Table views", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);
    const card = page.locator("#gpa-by-term");
    await expect(card).toBeVisible();
    const dotsBtn = card.getByRole("button", { name: "Dots", exact: true });
    const barsBtn = card.getByRole("button", { name: "Bars", exact: true });
    const tableBtn = card.getByRole("button", { name: "Table", exact: true });
    await expect(card).toHaveAttribute("data-view", "dots");
    await expect(dotsBtn).toHaveAttribute("aria-pressed", "true");
    await expect(barsBtn).toHaveAttribute("aria-pressed", "false");
    await expect(card.locator(".dots-ticks")).toBeVisible();
    await expect(card.locator(".bars-ticks")).toBeHidden();

    await barsBtn.click();
    await expect(card).not.toHaveAttribute("data-view");
    await expect(barsBtn).toHaveAttribute("aria-pressed", "true");
    await expect(dotsBtn).toHaveAttribute("aria-pressed", "false");
    await expect(card.locator(".bars-ticks")).toBeVisible();
    await expect(card.locator(".dots-ticks")).toBeHidden();

    await tableBtn.click();
    await expect(card).toHaveAttribute("data-view", "table");
    await expect(card.locator("table")).toBeVisible();

    await dotsBtn.click();
    await expect(card).toHaveAttribute("data-view", "dots");
    await expect(card.locator(".dots-ticks")).toBeVisible();
  });

  test("clicking a GPA by term bar or dot filters by semester and toggles off", async ({
    page,
  }, testInfo) => {
    await page.goto(`${algorithmsUrl}?instructorId=0006043085`);
    const card = page.locator("#gpa-by-term");
    const fallLink = card.getByRole("link", { name: "Filter by Fall 2024" });
    await fallLink.click();
    if (testInfo.project.name === "phone") {
      await expect(fallLink).toHaveAttribute("data-tip-open", "true");
      await fallLink.click();
    }
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).toHaveURL(/termCode=1252/);
    const activeLink = card.getByRole("link", {
      name: "Showing Fall 2024, clear term filter",
    });
    await expect(activeLink).toHaveAttribute("aria-current", "true");

    // Clicking the active semester in Dots view clears termCode while keeping instructorId.
    await card.getByRole("button", { name: "Dots", exact: true }).click();
    await activeLink.click();
    if (testInfo.project.name === "phone") {
      await expect(activeLink).toHaveAttribute("data-tip-open", "true");
      await activeLink.click();
    }
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).not.toHaveURL(/termCode=/);
  });

  test("clicking an offered term in When it's offered filters by semester", async ({
    page,
  }) => {
    await page.goto(`${algorithmsUrl}?instructorId=0006043085`);
    const offering = page.locator(".offering-pattern");
    await expect(offering).toBeVisible();
    await offering.getByRole("link", { name: "Filter by Fall 2024" }).click();
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).toHaveURL(/termCode=1252/);
    const activeCell = offering.getByRole("link", {
      name: "Showing Fall 2024, clear term filter",
    });
    await expect(activeCell).toHaveAttribute("aria-current", "true");

    await activeCell.click();
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).not.toHaveURL(/termCode=/);
  });

  test("an unknown course is a 404", async ({ page }) => {
    const response = await page.goto(
      "/courses/00000000-0000-0000-0000-000000000000",
    );
    expect(response?.status()).toBe(404);
  });

  test("/courses/null and /courses/ are a plain 404, never cached", async ({
    request,
  }) => {
    // Links built from a missing value end up as /courses/null (#758).
    for (const path of ["/courses/null", "/courses/"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(404);
      expect(response.headers()["cache-control"], path).toBe(
        "private, no-store",
      );
      expect(await response.text(), path).toContain(
        "<title>Page not found - Madgrades</title>",
      );
    }
  });

  test("never attributes GPA by term to a single semester when termCode is active", async ({
    page,
  }) => {
    await page.goto(`${algorithmsUrl}?termCode=1252`);

    const gpaCard = page.locator("#gpa-by-term");
    const gpaSource = gpaCard.locator(".source-attribution");
    await expect(gpaSource).toContainText("UW-Madison Registrar");
    await expect(gpaSource).not.toContainText("Fall 2024 Grade Report");

    // When per-term provenance is populated in the backing DB, verify the
    // expandable multi-term citations disclosure and per-row Table Report link.
    const trigger = gpaSource.locator(".citations-trigger");
    if ((await trigger.count()) > 0) {
      await trigger.click();
      const highlighted = gpaSource.locator(".citation-row.highlighted");
      await expect(highlighted).toHaveCount(1);
      await expect(highlighted).toContainText("Fall 2024");
      await expect(highlighted).toHaveAttribute("aria-current", "true");
      const rowPdfHref = await highlighted
        .getByRole("link", { name: /^Grade Report/ })
        .getAttribute("href");
      expect(rowPdfHref).toMatch(/^\/sources\/pdf\/1252\.pdf#page=\d+$/);
      const rowCsvHref = await highlighted
        .getByRole("link", { name: "CSV", exact: true })
        .getAttribute("href");
      expect(rowCsvHref).toContain("?plain=1#L");
      const rowReportHref = await highlighted
        .getByRole("link", { name: "Report a data issue for Fall 2024" })
        .getAttribute("href");
      expect(rowReportHref).toMatch(/^mailto:hello@madgrades\.com\?subject=/);
      // The full prefilled mailto is built on click; keep the mail app shut.
      await page.evaluate(() => {
        document.addEventListener("click", (event) => {
          event.preventDefault();
        });
      });
      const rowReport = highlighted.getByRole("link", {
        name: "Report a data issue for Fall 2024",
      });
      await rowReport.click();
      const filled = new URL((await rowReport.getAttribute("href")) ?? "");
      expect(filled.searchParams.get("subject")).toContain("(Fall 2024)");
      const body = filled.searchParams.get("body") ?? "";
      expect(body).toContain("Term: Fall 2024");
      expect(body).toMatch(
        /PDF \(pp?\. [\d–]+\): https:\/\/madgrades\.com\/sources\/pdf\/1252\.pdf/,
      );
      expect(body).toContain("?plain=1#L");

      await gpaCard.getByRole("button", { name: "Table", exact: true }).click();
      const tableReport = gpaCard
        .locator("table")
        .getByRole("link", { name: "Report a data issue for Fall 2024" });
      await expect(tableReport).toBeVisible();
    }
  });

  test("Share drawer opens with Madgrades QR code, active filter URL, and Escape closes", async ({
    page,
  }) => {
    await page.goto(
      "/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224",
    );
    const shareBtn = page.locator("header.course-heading [data-share-trigger]");
    await expect(shareBtn).toBeVisible();
    await shareBtn.click();

    const drawer = page.locator("[data-share-drawer]");
    await expect(drawer).toBeVisible();
    await expect(drawer.locator("[data-share-qr] svg")).toBeVisible();
    await expect(drawer.locator("[data-share-url-preview]")).toContainText(
      "/courses/kxsx/general-physics?instructorId=0005703142&termCode=1224",
    );
    await expect(drawer.locator("[data-share-copy]")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(shareBtn).toBeFocused();

    // Subject and Instructor headers expose the same Share drawer.
    await page.goto("/subjects/266/computer-sciences?range=5y");
    await page.locator("[data-share-trigger]").click();
    await expect(page.locator("[data-share-qr] svg")).toBeVisible();
    await expect(page.locator("[data-share-url-preview]")).toContainText(
      "/subjects/266/computer-sciences?range=5y",
    );
    await page.keyboard.press("Escape");

    await page.goto("/instructors/kvme/jeff-henriques");
    await page.locator("[data-share-trigger]").click();
    await expect(page.locator("[data-share-qr] svg")).toBeVisible();
    await expect(page.locator("[data-share-url-preview]")).toContainText(
      "/instructors/kvme/jeff-henriques",
    );
  });

  test("subject filter pills anchor to #courses and Show all courses does not jump to top", async ({
    page,
  }) => {
    await page.goto("/subjects/600");
    const coursesSection = page.locator("section#courses");
    await expect(coursesSection).toBeVisible();
    await coursesSection.scrollIntoViewIfNeeded();

    const firstLevelChip = coursesSection.locator("a.filter-chip").first();
    await expect(firstLevelChip).toHaveAttribute("href", /#courses$/);
    await firstLevelChip.click();
    await expect(page).toHaveURL(/#courses$/);

    const coursesTopAfterFilter = await coursesSection.evaluate(
      (el) => el.getBoundingClientRect().top,
    );
    expect(coursesTopAfterFilter).toBeLessThan(220);

    const clearLink = coursesSection.locator("a.clear-link");
    await expect(clearLink).toHaveAttribute("href", /#courses$/);
    await clearLink.click();
    await expect(page).toHaveURL(/#courses$/);

    const showAllToggle = coursesSection.locator("label.show-all-toggle");
    if ((await showAllToggle.count()) > 0) {
      await showAllToggle.scrollIntoViewIfNeeded();
      const scrollBefore = await page.evaluate(() => window.scrollY);
      await showAllToggle.click();
      const scrollAfter = await page.evaluate(() => window.scrollY);
      expect(Math.abs(scrollAfter - scrollBefore)).toBeLessThan(120);
    }
  });

  test("Course Compare preserves scroll position when picking an instructor", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mobile uses a modal filter sheet near the top.");
    await page.goto(
      "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
    );
    const filtersSection = page.locator("section.filters-section");
    await expect(filtersSection).toBeVisible();
    const firstInstructorPicker = picker(page, "Instructor").first();
    await firstInstructorPicker.waitFor({ state: "visible" });
    await filtersSection.scrollIntoViewIfNeeded();

    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(200);

    await Promise.all([
      page.waitForURL(/instructorId=/),
      pick(firstInstructorPicker, "MARC RENAULT"),
    ]);

    const scrollAfter = await page.evaluate(() => window.scrollY);
    expect(Math.abs(scrollAfter - scrollBefore)).toBeLessThan(120);
  });

  test("hero † footnote jumps to and auto-opens #sources MathML disclosure, and GPA ? tip links to methodology", async ({
    page,
  }) => {
    await page.goto("/courses/gxsj/introduction-to-algorithms");
    const sources = page.locator("details#sources");
    await expect(sources).toBeVisible();
    await expect(sources).not.toHaveAttribute("open", "");

    // GPA ? popover contains 1-line link to /about#methodology.
    const helpBtn = page.locator("header.course-heading button.help-tip");
    await helpBtn.click();
    await expect(
      page.locator('header.course-heading a[href="/about#methodology"]'),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // Clicking † opens #sources and shows MathML equation and methodology link.
    await page
      .getByRole("link", { name: "View GPA calculation and sources" })
      .click();
    await expect(sources).toHaveAttribute("open", "");
    await expect(sources.locator("math mfrac")).toBeVisible();
    await expect(sources.locator('a[href="/about#methodology"]')).toBeVisible();
  });

  test("with an instructor filter, the headline, each chart GPA and its † calculation agree", async ({
    page,
  }) => {
    await page.goto(`${algorithmsUrl}?instructorId=0006043085`);
    const heading = page.locator("header.course-heading");
    await expect(heading.locator(".gpa-scope")).toHaveText("MARC RENAULT");
    const headline = await heading.locator(".numeral.big").innerText();

    const sources = page.locator("details#sources");
    const selection = sources.locator("#sources-selection");
    const cumulative = sources.locator("#sources-cumulative");
    await expect(sources).not.toHaveAttribute("open", "");

    // The headline's † opens the instructor's calculation, which ends in the
    // headline's GPA.
    await heading
      .getByRole("link", { name: "View GPA calculation and sources" })
      .click();
    await expect(sources).toHaveAttribute("open", "");
    await expect(page).toHaveURL(/#sources-selection$/);
    await expect(selection.locator(".math-result")).toHaveText(headline);
    await expect(selection).toContainText("MARC RENAULT");

    // Each legend GPA carries a † to its own calculation, with the same GPA.
    const legend = page.locator(".grade-chart .legend").first();
    await expect(legend).toContainText(`MARC RENAULT · ${headline} GPA`);
    const cumulativeLegend = legend.locator("li").first();
    const cumulativeGpa = /· (\d\.\d\d) GPA/.exec(
      await cumulativeLegend.innerText(),
    )?.[1];
    await cumulativeLegend
      .getByRole("link", {
        name: "View the GPA calculation for All instructors",
      })
      .click();
    await expect(page).toHaveURL(/#sources-cumulative$/);
    await expect(cumulative.locator(".math-result")).toHaveText(
      cumulativeGpa ?? "missing",
    );
  });
});

test.describe("course comparison sources", { tag: "@journey:course" }, () => {
  test("each compared course's GPA † opens its own calculation, with that course's filter", async ({
    page,
  }) => {
    await page.goto(
      "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085&compareWith=gmup",
    );
    const cards = page.locator(".summary-card");
    const secondGpa = await cards.nth(1).locator(".numeral.big").innerText();
    await cards
      .nth(1)
      .getByRole("link", { name: /^View the GPA calculation for / })
      .click();
    await expect(page).toHaveURL(/#sources-course-2$/);
    const sources = page.locator("details#sources");
    await expect(sources).toHaveAttribute("open", "");
    const second = sources.locator("#sources-course-2");
    await expect(second.locator(".math-result")).toHaveText(secondGpa);
    const firstGpa = await cards.nth(0).locator(".numeral.big").innerText();
    await expect(sources.locator("#sources-course-1 .math-result")).toHaveText(
      firstGpa,
    );
  });
});

// Grading rules changed from Spring 2020 to Spring 2021, so every GPA by
// term chart shades those terms and names them, with or without a trend
// line (#722).
test.describe("COVID-19 semesters", { tag: "@journey:course" }, () => {
  for (const path of [
    "/courses/gxsj/introduction-to-algorithms",
    "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
    "/subjects/266/computer-sciences",
  ]) {
    test(`are shaded with a key on ${path}`, async ({ page }) => {
      await page.goto(path);
      const chart = page.locator(".gpa-chart").last();
      await expect(chart.locator(".pandemic-band")).toBeVisible();
      await expect(chart.locator(".pandemic-key")).toHaveText(
        "COVID-19 semesters",
      );
    });
  }
});
