import { expect, test, type Page } from "@playwright/test";
import { filter, pick, picker } from "./option-select.ts";

// PHYSICS 104, General Physics, as the owner saw it: GAGE BONNER taught it
// only in Spring 2022. Both are in the e2e fixture (e2e/fixture/).
const physics104 = "kxsx";
const physics104Url = `/courses/${physics104}/general-physics`;
const bonner = "0005703142";
const bonnerUrl = "/instructors/wupnv/gage-bonner";
const spring2022 = "1224";
const bonnerSpring = `${physics104Url}?instructorId=${bonner}&termCode=${spring2022}`;

function semesters(page: Page) {
  return picker(page, "Semesters");
}

/** The grade chart's title, which names the selection drawn. */
function chartTitle(page: Page) {
  return page
    .locator("#grade-chart")
    .getByText(/^General Physics: /)
    .first();
}

test.describe("course filters", { tag: "@journey:course" }, () => {
  test("offline, a change is undone and says why", async ({
    page,
    context,
  }) => {
    await page.goto(bonnerSpring);
    await expect(semesters(page)).toHaveValue("Spring 2022");
    await context.setOffline(true);
    await pick(semesters(page), "All semesters");
    await expect(
      page.getByText("You're offline. Couldn't load that selection."),
    ).toBeVisible();
    // The pickers still describe the chart under them.
    await expect(semesters(page)).toHaveValue("Spring 2022");
    await expect(page.locator(".ci-tile.active")).toContainText("GAGE BONNER");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Spring 2022, GAGE BONNER",
    );
    await expect(page).toHaveURL(bonnerSpring);
    await expect(
      page.locator("[data-filter-results]").first(),
    ).not.toHaveAttribute("aria-busy", "true");
    // Back online, the same change loads.
    await context.setOffline(false);
    await pick(semesters(page), "All semesters");
    await expect(page).not.toHaveURL(/termCode=/);
    await expect(semesters(page)).toHaveValue("All semesters");
  });

  test("a failed page load leaves the pickers on what is shown", async ({
    page,
  }) => {
    await page.goto(bonnerSpring);
    await expect(semesters(page)).toHaveValue("Spring 2022");
    // The phone thinks it is online, but the page never arrives.
    const { promise: failed, resolve: fail } =
      Promise.withResolvers<undefined>();
    await page.route(
      (url) =>
        url.pathname.includes(physics104) && !url.search.includes("termCode"),
      async (route) => {
        await failed;
        await route.abort("internetdisconnected");
      },
    );
    // While it loads, the chart says it is being replaced.
    const busy = page.evaluate(
      () =>
        new Promise<string | null>((resolve) => {
          const chart = document.querySelector("[data-filter-results]");
          if (chart === null) {
            resolve(null);
            return;
          }
          new MutationObserver(() => {
            resolve(chart.getAttribute("aria-busy"));
          }).observe(chart, { attributes: true });
        }),
    );
    // Enter from the keyboard, not the locator: a locator press waits for
    // the navigation it starts to commit, and this one is held until fail().
    await filter(semesters(page), "All semesters");
    await page.keyboard.press("Enter");
    expect(await busy).toBe("true");
    const requestFailed = page.waitForEvent("requestfailed");
    fail(undefined);
    await requestFailed;
    await page.unrouteAll();
    await page.goBack();
    await expect(page).toHaveURL(bonnerSpring);
    await expect(semesters(page)).toHaveValue("Spring 2022");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Spring 2022, GAGE BONNER",
    );
    await expect(
      page.locator("[data-filter-results]").first(),
    ).not.toHaveAttribute("aria-busy", "true");
  });

  test("back and forward show the pickers each page was drawn for", async ({
    page,
  }) => {
    await page.goto(bonnerSpring);
    await expect(semesters(page)).toHaveValue("Spring 2022");
    await pick(semesters(page), "All semesters");
    await expect(page).not.toHaveURL(/termCode=/);
    await expect(semesters(page)).toHaveValue("All semesters");

    await page.goBack();
    await expect(page).toHaveURL(bonnerSpring);
    await expect(semesters(page)).toHaveValue("Spring 2022");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Spring 2022, GAGE BONNER",
    );
    await expect(
      page.locator("[data-filter-results]").first(),
    ).not.toHaveAttribute("aria-busy", "true");

    await page.goForward();
    await expect(page).not.toHaveURL(/termCode=/);
    await expect(semesters(page)).toHaveValue("All semesters");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: All semesters, GAGE BONNER",
    );
  });

  test("a course opened from a pressed link shows its own selection", async ({
    page,
  }) => {
    await page.goto(bonnerUrl);
    const link = page
      .locator(`a[href="${physics104Url}?instructorId=${bonner}"]`)
      .first();
    // Pressed and held, as a thumb does, so load-on-press adds its rule
    // before the click. Chrome refuses to prerender under DevTools
    // (PrerenderingDisabledByDevTools), so here the page comes from the
    // rule's prefetch; a phone shows the prerendered page.
    await link.hover();
    await page.mouse.down();
    await expect(page.locator('script[type="speculationrules"]')).toHaveCount(
      1,
    );
    await page.mouse.up();
    await expect(page).toHaveURL(new RegExp(`instructorId=${bonner}`));
    await expect(page.locator(".ci-tile.active")).toContainText("GAGE BONNER");
    await expect(semesters(page)).toHaveValue("All semesters");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: All semesters, GAGE BONNER",
    );
    // Changing a picker on a prerendered page loads the new selection.
    await pick(semesters(page), "Spring 2022");
    await expect(page).toHaveURL(/termCode=1224/);
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Spring 2022, GAGE BONNER",
    );
  });

  // With the timeframe at its default, going back only empties the term
  // and instructor, so the link says Clear and how many (docs/DESIGN.md).
  test("Clear (N) appears for semester-only, instructor-only, and both filters", async ({
    page,
  }) => {
    const clear = page.getByRole("link", { name: /^Clear \(\d+\)$/ });
    await page.goto(physics104Url);
    await expect(clear).toHaveCount(0);

    for (const [filteredUrl, count] of [
      [`${physics104Url}?termCode=${spring2022}`, 1],
      [`${physics104Url}?instructorId=${bonner}`, 1],
      [bonnerSpring, 2],
    ] as const) {
      await page.goto(filteredUrl);
      await expect(clear).toHaveText(`Clear (${String(count)})`);
      await expect(page.getByRole("link", { name: "Reset" })).toHaveCount(0);
      await clear.click();
      await expect(page).toHaveURL(physics104Url);
      await expect(clear).toHaveCount(0);
    }
  });

  for (const width of [360, 390]) {
    test(`Clear stays inside a ${String(width)}px viewport without horizontal overflow`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "phone", "phone widths only");
      await page.setViewportSize({ width, height: 800 });

      for (const filteredUrl of [
        `${physics104Url}?termCode=${spring2022}`,
        `${physics104Url}?instructorId=${bonner}`,
        bonnerSpring,
      ]) {
        await page.goto(filteredUrl);
        const reset = page.locator(".quick-pills a.reset-pill");
        await expect(reset).toBeVisible();
        const box = await reset.boundingBox();
        expect(box).not.toBeNull();
        if (box !== null) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(width);
        }
        const scrollWidth = await page.evaluate(
          () => document.documentElement.scrollWidth,
        );
        expect(scrollWidth).toBeLessThanOrEqual(width);
      }
    });
  }

  test("tapping the active semester pill clear button removes only termCode while the label opens the picker", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(bonnerSpring);

    // Tapping the semester pill label still opens the semester picker sheet.
    const semesterBtn = page.getByRole("button", { name: "Spring 2022" });
    await expect(semesterBtn).toBeVisible();
    await semesterBtn.click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await expect(sheet).toBeVisible();
    await page.getByRole("button", { name: "Close filters" }).click();
    await expect(sheet).toBeHidden();

    // Tapping the semester pill's clear button removes termCode and keeps instructorId.
    const clearTerm = page.getByRole("link", { name: "Remove Spring 2022" });
    await expect(clearTerm).toBeVisible();
    await clearTerm.click();
    await expect(page).toHaveURL(`${physics104Url}?instructorId=${bonner}`);
    await expect(page.getByRole("button", { name: "Semester" })).toBeVisible();
    await expect(page.locator(".quick-pills a.reset-pill")).toBeVisible();
  });

  test("tapping Semesters in the mobile filter sheet shows the first option without forcing the keyboard", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    await page.goto(physics104Url);
    await semesters(page).waitFor({ state: "attached" });

    await page.locator("[data-opens-sheet]").first().click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await expect(sheet).toBeVisible();

    const input = semesters(page);
    await expect(input).toHaveAttribute("inputmode", "none");
    await input.click();
    await expect(input).toHaveAttribute("aria-expanded", "true");

    const firstOption = sheet
      .locator('[data-picker-field="semester"]')
      .getByRole("listbox")
      .getByRole("option")
      .first();
    await expect(firstOption).toBeVisible();
    const box = await firstOption.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    if (box !== null && viewport !== null) {
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    }
  });

  test("desktop sidebar lists Timeframe, Instructor and Semesters in order", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop sidebar only");
    await page.goto(physics104Url);
    const rail = page.locator("aside.rail");
    await expect(picker(page, "Instructor")).toBeVisible();
    await expect(rail.locator(".course-filters-wrap .field-label")).toHaveText([
      "Timeframe",
      "Instructor",
      "Semesters",
    ]);

    // Picking from it filters the page, as on a phone. The picker is the
    // only place the rail names the instructor, and the Semesters "All"
    // choice stays short enough to read.
    await pick(picker(page, "Instructor"), "GAGE BONNER");
    await expect(page).toHaveURL(new RegExp(`instructorId=${bonner}`));
    await expect(picker(page, "Instructor")).toHaveValue("GAGE BONNER");
    await expect(rail.getByText("GAGE BONNER", { exact: true })).toHaveCount(0);
    await expect(semesters(page)).toHaveValue("All semesters");

    // "All instructors" clears the choice.
    await pick(picker(page, "Instructor"), "All instructors");
    await expect(page).not.toHaveURL(/instructorId=/);
  });

  test("Escape closes a course filter picker with aria-expanded=false and Tab moves straight to the next control", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop sidebar only");
    await page.goto(physics104Url);
    const instructor = picker(page, "Instructor");
    const semester = semesters(page);
    await expect(instructor).toBeVisible();
    await expect(semester).toBeVisible();

    // Open Instructor, press Escape: list closes, aria-expanded is false,
    // label stays intact, and focus stays on the combobox.
    await instructor.focus();
    await expect(instructor).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(instructor).toHaveAttribute("aria-expanded", "false");
    await expect(instructor).toHaveValue("All instructors");
    await expect(instructor).toBeFocused();

    // One Tab moves straight to the Semesters picker, not document.body.
    await page.keyboard.press("Tab");
    await expect(semester).toBeFocused();
    await expect(semester).toHaveAttribute("aria-expanded", "true");

    // Escape closes Semesters with aria-expanded=false, and one Tab moves to
    // the next interactive control rather than stopping on document.body.
    await page.keyboard.press("Escape");
    await expect(semester).toHaveAttribute("aria-expanded", "false");
    await expect(semester).toHaveValue("All semesters");
    await expect(semester).toBeFocused();
    await page.keyboard.press("Tab");
    const activeTagAfterEscape = await page.evaluate(
      () => document.activeElement?.tagName ?? "",
    );
    expect(activeTagAfterEscape).not.toBe("BODY");

    // Tabbing directly out of an open picker also skips the scrollable listbox
    // instead of blurring into it and dropping focus onto document.body.
    await instructor.focus();
    await expect(instructor).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await expect(semester).toBeFocused();
    await expect(instructor).toHaveAttribute("aria-expanded", "false");
  });

  test("mobile quick-action row keeps Semester, Instructor, and Compare on one row and opens Instructor picker in Filters sheet", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    for (const width of [375, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(physics104Url);
      const semesterPill = page.getByRole("button", { name: "Semester" });
      const instructorPill = page.getByRole("button", { name: "Instructor" });
      const comparePill = page.locator(".quick-pills .compare-pill");
      await expect(semesterPill).toBeVisible();
      await expect(instructorPill).toBeVisible();
      await expect(comparePill).toBeVisible();

      const [semBox, instBox, cmpBox] = await Promise.all([
        semesterPill.boundingBox(),
        instructorPill.boundingBox(),
        comparePill.boundingBox(),
      ]);
      expect(semBox).not.toBeNull();
      expect(instBox).not.toBeNull();
      expect(cmpBox).not.toBeNull();
      if (semBox !== null && instBox !== null && cmpBox !== null) {
        expect(Math.abs(semBox.y - instBox.y)).toBeLessThan(2);
        expect(Math.abs(semBox.y - cmpBox.y)).toBeLessThan(2);
        expect(cmpBox.x + cmpBox.width).toBeLessThanOrEqual(width);
      }
    }

    // Tapping Instructor opens the Filters sheet with both pickers visible and
    // focuses Instructor without forcing the on-screen keyboard.
    await picker(page, "Instructor").waitFor({ state: "attached" });
    await page.getByRole("button", { name: "Instructor" }).click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await expect(sheet).toBeVisible();
    await expect(
      sheet.locator('[data-picker-field="instructor"]'),
    ).toBeVisible();
    await expect(sheet.locator('[data-picker-field="semester"]')).toBeVisible();

    const instInput = picker(page, "Instructor");
    await expect(instInput).toHaveAttribute("inputmode", "none");
    await expect(instInput).toHaveAttribute("aria-expanded", "true");

    // Pick GAGE BONNER and verify the active instructor pill supports both
    // reopening the picker and clearing only instructorId.
    await instInput.fill("GAGE BONNER");
    await instInput.press("Enter");
    await expect(page).toHaveURL(new RegExp(`instructorId=${bonner}`));

    const activeInstBtn = page.locator(
      '.quick-pills [data-focus-picker="instructor"]',
    );
    await expect(activeInstBtn).toContainText("GAGE BONNER");
    const clearInst = page.getByRole("link", { name: "Remove GAGE BONNER" });
    await expect(clearInst).toBeVisible();
    await clearInst.click();
    await expect(page).toHaveURL(physics104Url);
  });
});
