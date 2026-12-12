import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const algorithmsUrl = "/courses/gxsj/introduction-to-algorithms";

test.describe("chart table toggle", { tag: "@journey:course" }, () => {
  test("toggles both GradeChart and GpaChart between Bars and Table views", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);

    const cards = page.locator(".chart-card");
    const gradeCard = cards.first();
    const gpaCard = cards.nth(1);

    await expect(
      gradeCard.getByRole("button", { name: "Bars", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(gradeCard.locator("#grade-chart .chart")).toBeVisible();

    const gradePngBtn = gradeCard.getByRole("button", { name: "Download PNG" });
    await expect(gradePngBtn).toBeVisible();
    const [gradePng] = await Promise.all([
      page.waitForEvent("download"),
      gradePngBtn.click(),
    ]);
    expect(gradePng.suggestedFilename()).toBe("comp-sci-577-cumulative.png");

    const gpaPngBtn = gpaCard.getByRole("button", { name: "Download PNG" });
    await expect(gpaPngBtn).toBeVisible();
    await expect(gpaCard.locator(".source-attribution")).toBeVisible();
    await gpaCard.getByRole("button", { name: "Dots", exact: true }).click();
    await expect(gpaPngBtn).toBeVisible();
    const [gpaPng] = await Promise.all([
      page.waitForEvent("download"),
      gpaPngBtn.click(),
    ]);
    expect(gpaPng.suggestedFilename()).toBe("comp-sci-577-gpa-by-term.png");

    await gradeCard.getByRole("button", { name: "Table", exact: true }).click();
    await expect(
      gradeCard.getByRole("button", { name: "Table", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(gradeCard.locator("#grade-chart .chart")).toBeHidden();
    await expect(gradeCard.getByRole("table")).toBeVisible();
    await expect(
      gradeCard.getByRole("columnheader", { name: "Grade", exact: true }),
    ).toBeVisible();
    await expect(
      gradeCard.getByRole("columnheader", {
        name: "Share of A to F grades",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      gradeCard.getByRole("columnheader", { name: "Grades", exact: true }),
    ).toBeVisible();

    const gradeCsvBtn = gradeCard.getByRole("button", { name: "Download CSV" });
    await expect(gradeCsvBtn).toBeVisible();
    const [gradeDownload] = await Promise.all([
      page.waitForEvent("download"),
      gradeCsvBtn.click(),
    ]);
    expect(gradeDownload.suggestedFilename()).toBe(
      "comp-sci-577-cumulative.csv",
    );
    // The file says what the numbers are and where they come from.
    const gradeCsv = await readFile(await gradeDownload.path(), "utf8");
    expect(gradeCsv).toContain("\r\n\r\nChart,");
    expect(gradeCsv).toMatch(/\r\nPage,http:\/\/[^\r]*\/courses\/gxsj/);
    expect(gradeCsv).toContain(
      "\r\nSource,UW-Madison Office of the Registrar grade reports\r\n",
    );

    await gpaCard.getByRole("button", { name: "Table", exact: true }).click();
    await expect(gpaCard.locator(".gpa-chart .plot")).toBeHidden();
    await expect(gpaCard.getByRole("table")).toBeVisible();
    const termHeader = gpaCard.getByRole("columnheader", { name: "Term" });
    await expect(termHeader).toBeVisible();
    await expect(termHeader).toHaveAttribute("aria-sort", "descending");

    // Newest term is first by default; clicking Term sorts oldest first.
    const firstTermDesc = await gpaCard
      .locator("tbody tr")
      .first()
      .locator("th")
      .textContent();
    await termHeader.click();
    await expect(termHeader).toHaveAttribute("aria-sort", "ascending");
    const firstTermAsc = await gpaCard
      .locator("tbody tr")
      .first()
      .locator("th")
      .textContent();
    expect(firstTermDesc).not.toBe(firstTermAsc);
    expect(firstTermDesc ?? "").toMatch(/202\d/);
    expect(firstTermAsc ?? "").toMatch(/199\d|200\d/);

    // Sticky header background must be opaque so body rows never bleed through.
    const thBg = await termHeader.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    );
    expect(thBg).not.toBe("rgba(0, 0, 0, 0)");
    expect(thBg).not.toBe("transparent");

    const gpaCsvBtn = gpaCard.getByRole("button", { name: "Download CSV" });
    await expect(gpaCsvBtn).toBeVisible();
    const [gpaDownload] = await Promise.all([
      page.waitForEvent("download"),
      gpaCsvBtn.click(),
    ]);
    expect(gpaDownload.suggestedFilename()).toBe(
      "comp-sci-577-gpa-by-term.csv",
    );

    await gradeCard.getByRole("button", { name: "Bars", exact: true }).click();
    await expect(gradeCard.locator("#grade-chart .chart")).toBeVisible();
  });

  test("uses descriptive entity filenames on filtered course, subject, and comparison pages", async ({
    page,
  }) => {
    await page.goto(`${algorithmsUrl}?instructorId=0006043085&termCode=1252`);
    const filteredCards = page.locator(".chart-card");
    const [filteredGradePng] = await Promise.all([
      page.waitForEvent("download"),
      filteredCards
        .first()
        .getByRole("button", { name: "Download PNG" })
        .click(),
    ]);
    expect(filteredGradePng.suggestedFilename()).toBe(
      "comp-sci-577-marc-renault-fall-2024.png",
    );
    const [filteredGpaPng] = await Promise.all([
      page.waitForEvent("download"),
      filteredCards
        .nth(1)
        .getByRole("button", { name: "Download PNG" })
        .click(),
    ]);
    expect(filteredGpaPng.suggestedFilename()).toBe(
      "comp-sci-577-marc-renault-gpa-by-term.png",
    );

    // A pair's CSV names whose grades each Grades column counts, gives exact
    // counts rather than the table's compact ones, and leaves out the counts
    // shown under each GPA on phones.
    await filteredCards
      .nth(1)
      .getByRole("button", { name: "Table", exact: true })
      .click();
    const [filteredGpaCsv] = await Promise.all([
      page.waitForEvent("download"),
      filteredCards
        .nth(1)
        .getByRole("button", { name: "Download CSV" })
        .click(),
    ]);
    const csvPath = await filteredGpaCsv.path();
    const [head = "", firstRow = ""] = (await readFile(csvPath, "utf8")).split(
      "\n",
    );
    expect(head).toMatch(/All instructors grades/i);
    expect(head).toMatch(/Marc Renault grades/i);
    expect(firstRow).not.toMatch(/\d grades/);
    expect(firstRow).toMatch(/^\w+ \d{4},[\d.]+,\d+,/);

    await page.goto("/subjects/266/computer-sciences");
    const subjectCards = page.locator(".chart-card");
    await subjectCards
      .first()
      .getByRole("button", { name: "Table", exact: true })
      .click();
    const [subjectCsv] = await Promise.all([
      page.waitForEvent("download"),
      subjectCards
        .first()
        .getByRole("button", { name: "Download CSV" })
        .click(),
    ]);
    expect(subjectCsv.suggestedFilename()).toBe(
      "computer-sciences-cumulative.csv",
    );
    const [subjectGpaPng] = await Promise.all([
      page.waitForEvent("download"),
      subjectCards.nth(1).getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(subjectGpaPng.suggestedFilename()).toBe(
      "computer-sciences-gpa-by-term.png",
    );
    // Each term's Source cell holds the Registrar PDF and CSV URLs.
    await subjectCards
      .nth(1)
      .getByRole("button", { name: "Table", exact: true })
      .click();
    const [subjectGpaCsv] = await Promise.all([
      page.waitForEvent("download"),
      subjectCards.nth(1).getByRole("button", { name: "Download CSV" }).click(),
    ]);
    const gpaCsv = await readFile(await subjectGpaCsv.path(), "utf8");
    expect(gpaCsv).toMatch(/,http:\/\/[^,\r]*\/sources\/pdf\/\d+\.pdf/);
    expect(gpaCsv).toContain("madgrades-course-data");
    expect(gpaCsv).not.toContain("Grade Report");

    await page.goto(`${algorithmsUrl}?compareWith=gmup`);
    const compareCards = page.locator(".chart-card");
    const [compareGradePng] = await Promise.all([
      page.waitForEvent("download"),
      compareCards
        .first()
        .getByRole("button", { name: "Download PNG" })
        .click(),
    ]);
    expect(compareGradePng.suggestedFilename()).toBe(
      "comp-sci-577-vs-math-340-grade-distribution.png",
    );
    const [compareGpaPng] = await Promise.all([
      page.waitForEvent("download"),
      compareCards.nth(1).getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(compareGpaPng.suggestedFilename()).toBe(
      "comp-sci-577-vs-math-340-gpa-by-term.png",
    );
  });
});

test.describe("gpa chart touch two-tap", { tag: "@journey:course" }, () => {
  test("first tap pins tooltip on touch devices, tapping outside dismisses, and second tap filters", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "phone",
      "Touch coarse-pointer two-tap applies to phone project",
    );
    await page.goto(algorithmsUrl);
    const isCoarse = await page.evaluate(
      () => window.matchMedia("(hover: none), (pointer: coarse)").matches,
    );
    expect(isCoarse).toBe(true);

    const bar = page.locator(".gpa-chart a.column.clickable").last();
    const targetHref = await bar.getAttribute("href");
    expect(targetHref).toMatch(/termCode=/);

    // First tap pins the tooltip instead of navigating.
    await bar.tap();
    await expect(page).toHaveURL(algorithmsUrl);
    await expect(bar).toHaveAttribute("data-tip-open", "true");
    await expect(bar.locator(".tip")).toBeVisible();
    await expect(bar.locator(".tip-hint")).toBeVisible();
    await expect(bar.locator(".tip-hint")).toHaveText("Tap again to filter");

    // Tapping outside dismisses the pinned tooltip.
    await page.getByRole("heading", { level: 1 }).tap();
    await expect(bar).not.toHaveAttribute("data-tip-open", "true");
    await expect(bar.locator(".tip")).toBeHidden();

    // Re-tap pins again, and a second tap on the same bar navigates.
    await bar.tap();
    await expect(bar).toHaveAttribute("data-tip-open", "true");
    await bar.tap();
    await expect(page).toHaveURL(/termCode=/);
  });

  test("single click filters immediately on desktop pointers", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop fine-pointer single-click applies to desktop project",
    );
    await page.goto(algorithmsUrl);
    const bar = page.locator(".gpa-chart a.column.clickable").last();
    await bar.click();
    await expect(page).toHaveURL(/termCode=/);
  });
});

test.describe("theme switcher", { tag: "@journey:home" }, () => {
  test("syncs 3-way footer System / Light / Dark switcher with header toggle and OS scheme", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");

    const systemBtn = page.getByRole("button", { name: "System", exact: true });
    const lightBtn = page.getByRole("button", { name: "Light", exact: true });
    const darkBtn = page.getByRole("button", { name: "Dark", exact: true });

    await expect(systemBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await darkBtn.click();
    await expect(darkBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(
      await page.evaluate(() => localStorage.getItem("madgrades-theme")),
    ).toBe("dark");

    await systemBtn.click();
    await expect(systemBtn).toHaveAttribute("aria-pressed", "true");
    expect(
      await page.evaluate(() => localStorage.getItem("madgrades-theme")),
    ).toBeNull();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await lightBtn.click();
    await expect(lightBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(
      await page.evaluate(() => localStorage.getItem("madgrades-theme")),
    ).toBe("light");
  });
});

test.describe("search sparkline preview", { tag: "@journey:search" }, () => {
  test("peeks on sparkline hover/tap without swapping on course title hover", async ({
    page,
  }) => {
    await page.goto("/");
    const input = page.getByRole("combobox");
    await input.fill("math");

    const liveTitle = page.locator(".search-box-live-title");
    await expect(liveTitle).toBeVisible();
    const firstTitle = await liveTitle.textContent();

    const secondOption = page.locator(".search-box-option-wrap").nth(1);
    const secondLink = secondOption.locator("a.search-box-option-course");
    const secondTitle = await secondLink
      .locator(".search-box-title")
      .textContent();
    expect(secondTitle).not.toBe(firstTitle);

    await secondLink.hover();
    await expect(liveTitle).toHaveText(firstTitle ?? "");

    const sparkBtn = secondOption.locator(".search-box-spark-btn");
    await sparkBtn.click();
    await expect(liveTitle).toHaveText(secondTitle ?? "");
    await expect(sparkBtn).toHaveAttribute("aria-pressed", "true");

    await sparkBtn.click();
    await expect(liveTitle).toHaveText(firstTitle ?? "");
    await expect(sparkBtn).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("baseline comparisons", { tag: "@journey:course" }, () => {
  test("toggles parent subject baseline on a course page and works without JavaScript", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(algorithmsUrl);

    const toggle = page.getByRole("link", { name: "vs. COMP SCI" });
    await expect(toggle).toBeVisible();
    await toggle.click();

    await expect(page).toHaveURL(/baseline=subject/);
    await expect(page.locator(".chart-card h2").first()).toHaveText(
      "COMP SCI 577 vs. COMP SCI average",
    );
    await expect(page.locator("#grade-chart .legend li")).toHaveCount(2);

    const fiveYearToggle = page.getByRole("link", { name: "vs. Last 5 yrs" });
    await expect(fiveYearToggle).toBeVisible();
    await fiveYearToggle.click();

    await expect(page).toHaveURL(/baseline=5y/);
    await expect(page.locator(".chart-card h2").first()).toHaveText(
      "All time vs. Last 5 yrs",
    );
    await expect(page.locator("#grade-chart .legend li")).toHaveCount(2);

    const hide5y = page.getByRole("link", {
      name: "Hide last 5 years overlay",
    });
    await expect(hide5y).toHaveAttribute("aria-current", "true");
    await hide5y.click();

    await expect(page).toHaveURL(algorithmsUrl);
    await expect(page.locator("#grade-chart .legend")).toHaveCount(0);
    await context.close();
  });

  test("toggles last-5-years baseline on a subject page", async ({ page }) => {
    await page.goto("/subjects/266/computer-sciences");

    const toggle = page.getByRole("link", { name: "vs. Last 5 yrs" });
    await expect(toggle).toBeVisible();
    await toggle.click();

    await expect(page).toHaveURL(/baseline=5y/);
    await expect(page.locator(".chart-card h2").first()).toHaveText(
      "All time vs. Last 5 yrs",
    );
    await expect(page.locator("#grade-chart .legend li")).toHaveCount(2);

    const hide = page.getByRole("link", {
      name: "Hide last 5 years comparison",
    });
    await expect(hide).toHaveAttribute("aria-current", "true");
    await hide.click();

    await expect(page).toHaveURL("/subjects/266/computer-sciences");
    await expect(page.locator("#grade-chart .legend")).toHaveCount(0);
  });
});
