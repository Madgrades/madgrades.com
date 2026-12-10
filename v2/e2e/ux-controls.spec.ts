import { expect, test } from "@playwright/test";

const algorithmsUrl = "/courses/gxsj/introduction-to-algorithms";

test.describe("chart table toggle", { tag: "@journey:course" }, () => {
  test("toggles both GradeChart and GpaChart between Chart and Table views", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);

    const cards = page.locator(".chart-card");
    const gradeCard = cards.first();
    const gpaCard = cards.nth(1);

    await expect(
      gradeCard.getByRole("button", { name: "Chart", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(gradeCard.locator("#grade-chart .chart")).toBeVisible();

    const gradePngBtn = gradeCard.getByRole("button", { name: "Download PNG" });
    await expect(gradePngBtn).toBeVisible();
    const [gradePng] = await Promise.all([
      page.waitForEvent("download"),
      gradePngBtn.click(),
    ]);
    expect(gradePng.suggestedFilename()).toMatch(/\.png$/);

    const gpaPngBtn = gpaCard.getByRole("button", { name: "Download PNG" });
    await expect(gpaPngBtn).toBeVisible();
    await expect(gpaCard.locator(".source-attribution")).toBeVisible();
    await gpaCard.getByRole("button", { name: "Dots", exact: true }).click();
    await expect(gpaPngBtn).toBeVisible();
    const [gpaPng] = await Promise.all([
      page.waitForEvent("download"),
      gpaPngBtn.click(),
    ]);
    expect(gpaPng.suggestedFilename()).toMatch(/\.png$/);

    await gradeCard.getByRole("button", { name: "Table", exact: true }).click();
    await expect(
      gradeCard.getByRole("button", { name: "Table", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(gradeCard.locator("#grade-chart .chart")).toBeHidden();
    await expect(gradeCard.getByRole("table")).toBeVisible();
    await expect(
      gradeCard.getByRole("columnheader", { name: "Grade" }),
    ).toBeVisible();
    await expect(
      gradeCard.getByRole("columnheader", { name: "Share", exact: true }),
    ).toBeVisible();
    await expect(
      gradeCard.getByRole("columnheader", { name: "Students", exact: true }),
    ).toBeVisible();

    const gradeCsvBtn = gradeCard.getByRole("button", { name: "Download CSV" });
    await expect(gradeCsvBtn).toBeVisible();
    const [gradeDownload] = await Promise.all([
      page.waitForEvent("download"),
      gradeCsvBtn.click(),
    ]);
    expect(gradeDownload.suggestedFilename()).toMatch(/\.csv$/);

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
    expect(gpaDownload.suggestedFilename()).toMatch(/\.csv$/);

    await gradeCard.getByRole("button", { name: "Chart", exact: true }).click();
    await expect(gradeCard.locator("#grade-chart .chart")).toBeVisible();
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
