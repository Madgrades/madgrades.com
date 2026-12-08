import { expect, test, type Locator, type Page } from "@playwright/test";

// PHYSICS 104, General Physics, as the owner saw it: GAGE BONNER taught it
// only in Spring 2022.
const physics104 = "38430913-e12c-3291-a0dd-68476b5df730";
const bonner = "0005703142";
const spring2022 = "1224";
const bonnerSpring = `/courses/${physics104}?instructorId=${bonner}&termCode=${spring2022}`;

/** Opens the semester list and picks `label` (the OptionSelect combobox). */
async function pick(picker: Locator, label: string) {
  await picker.click();
  // The list opens only once the island has hydrated.
  await expect(picker).toHaveAttribute("aria-expanded", "true");
  await picker.fill(label);
  await picker.press("Enter");
}

/** A hydrated picker: the island's text box, not the native select. */
function picker(page: Page, name: string) {
  return page.getByRole("combobox", { name }).and(page.locator("input"));
}

function semesters(page: Page) {
  return picker(page, "Semesters");
}

function instructors(page: Page) {
  return picker(page, "Instructors");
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
    await expect(instructors(page)).toHaveValue("GAGE BONNER");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Cumulative vs. GAGE BONNER (Spring 2022)",
    );
    await expect(page).toHaveURL(bonnerSpring);
    await expect(
      page.locator("[data-filter-results]").first(),
    ).not.toHaveAttribute("aria-busy", "true");
    // Back online, the same change loads.
    await context.setOffline(false);
    await pick(semesters(page), "All semesters");
    await expect(page).not.toHaveURL(/termCode=/);
    await expect(semesters(page)).toHaveValue("All semesters (GAGE BONNER)");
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
    await pick(semesters(page), "All semesters");
    expect(await busy).toBe("true");
    const requestFailed = page.waitForEvent("requestfailed");
    fail(undefined);
    await requestFailed;
    await page.unrouteAll();
    await page.goBack();
    await expect(page).toHaveURL(bonnerSpring);
    await expect(semesters(page)).toHaveValue("Spring 2022");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Cumulative vs. GAGE BONNER (Spring 2022)",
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
    await expect(semesters(page)).toHaveValue("All semesters (GAGE BONNER)");

    await page.goBack();
    await expect(page).toHaveURL(bonnerSpring);
    await expect(semesters(page)).toHaveValue("Spring 2022");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Cumulative vs. GAGE BONNER (Spring 2022)",
    );
    await expect(
      page.locator("[data-filter-results]").first(),
    ).not.toHaveAttribute("aria-busy", "true");

    await page.goForward();
    await expect(page).not.toHaveURL(/termCode=/);
    await expect(semesters(page)).toHaveValue("All semesters (GAGE BONNER)");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Cumulative vs. GAGE BONNER",
    );
  });

  test("a course opened from a pressed link shows its own selection", async ({
    page,
  }) => {
    await page.goto(`/instructors/${bonner}`);
    const link = page.locator(
      `a[href="/courses/${physics104}?instructorId=${bonner}"]`,
    );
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
    await expect(instructors(page)).toHaveValue("GAGE BONNER");
    await expect(semesters(page)).toHaveValue("All semesters (GAGE BONNER)");
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Cumulative vs. GAGE BONNER",
    );
    // Changing a picker on a prerendered page loads the new selection.
    await pick(semesters(page), "Spring 2022");
    await expect(page).toHaveURL(/termCode=1224/);
    await expect(chartTitle(page)).toHaveText(
      "General Physics: Cumulative vs. GAGE BONNER (Spring 2022)",
    );
  });
});
