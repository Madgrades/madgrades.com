import { expect, test } from "@playwright/test";

// The fixture's course-db carries every program of the Guide, with grades
// for only its cut-down courses: COMP SCI 252 and 577 among them, not
// COMP SCI 300, so most of Computer Sciences, BS has no card.
const computerSciences = "/majors/computer-sciences-bs";

test.describe("Majors in Labs", { tag: "@journey:flags" }, () => {
  test("are not found until the visitor turns them on", async ({ page }) => {
    for (const path of ["/majors", computerSciences]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }

    await page.goto("/labs");
    const row = page.locator("[data-flag='majors']");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await row.locator("[data-flag-page]").click();

    await expect(page).toHaveURL(/\/majors$/);
    // The link reads its name, then the school offering it.
    await page
      .getByRole("link", { name: /^Computer Sciences, BS\b/ })
      .first()
      .click();
    await expect(page).toHaveURL(computerSciences);
    await expect(page.locator("h1")).toHaveText("Computer Sciences, BS");
  });

  test("list majors like the other directories, with a filter that marks what matched", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.goto("/majors");
    await expect(page.locator("h1")).toHaveText("Majors");
    await expect(
      page.getByRole("navigation", { name: "Jump to a letter" }),
    ).toBeVisible();
    const filter = page.getByRole("searchbox", { name: "Filter majors" });
    await filter.fill("computr sci");
    await expect(page).toHaveURL(/\/majors\?q=computr\+sci$/);
    const rows = page.locator(".majors-directory li:not([hidden])");
    const row = rows.filter({ hasText: "Computer Sciences, BS" });
    await expect(row).toHaveCount(1);
    await expect(row.locator("[data-row-name] mark")).toHaveText([
      "Computer",
      "Sci",
    ]);
    // "sci" also starts "Science" in the school under the name.
    await expect(row.locator("[data-row-note] mark")).toHaveText(["Sci"]);
    await expect(page.locator("[data-local-count]")).toContainText(
      /matching major/,
    );
    await filter.fill("engineering college");
    const engineering = rows.filter({ hasText: "Aerospace Engineering, BS" });
    await expect(engineering.locator("[data-row-note] mark")).toHaveText([
      "College",
      "Engineering",
    ]);
    await filter.fill("zzzz");
    await expect(page.getByText("No majors match that.")).toBeVisible();
  });

  test("show a major's groups as compact course rows, with one notice", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    const response = await page.goto(computerSciences);
    expect(response?.status()).toBe(200);

    const notice = page.locator("[data-major-notice]");
    await expect(notice).toHaveCount(1);
    await expect(notice).toContainText("Not official and may be wrong.");
    // The source line just names the catalog and its page, with no
    // thousands separator.
    await expect(page.locator(".major-head .subtitle")).toHaveText(
      /^\d{4}\u2060?–\u2060?\d{2} course catalog, page \d+$/,
    );
    for (const name of [
      "course catalog",
      "Degree Audit (DARS)",
      "academic advisor",
    ]) {
      await expect(notice.getByRole("link", { name })).toHaveCount(1);
    }

    const groups = page.locator("[data-major-group]");
    await expect(groups.first()).toContainText("Take all of these");
    await expect(page.getByText("Pick one").first()).toBeVisible();
    const card = page
      .locator("[data-major-requirements] .directory-row")
      .filter({ hasText: "COMP SCI 577" })
      .first();
    await expect(card).toHaveAttribute("href", /^\/courses\//);
    await expect(page.locator(".source-attribution")).toContainText(
      "course catalog",
    );
  });

  test("a major whose requirements couldn't be read says so and links the Guide", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.goto("/majors/communication-arts-ba");
    const empty = page.locator("[data-major-empty]");
    await expect(empty).toContainText(
      "We couldn't read this major's requirements.",
    );
    await expect(
      empty.getByRole("link", { name: "See them in the catalog." }),
    ).toHaveAttribute("href", /\.pdf#page=\d+$/);
  });

  test("advice and unclear groups are never shown as required or ordered", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.goto("/majors/economics-ba");
    await expect(page.locator("[data-major-requirements]")).not.toContainText(
      /preparation for ph\.?d/i,
    );
    await expect(
      page.locator("[data-major-order]").filter({ hasText: "MATH 521" }),
    ).toHaveCount(0);

    await page.goto("/majors/data-science-bs");
    const groups = page.locator("[data-major-group]");
    await expect(groups.filter({ hasText: /^or / })).toHaveCount(0);
    await expect(
      groups.filter({ hasText: "Data Modeling" }).locator(".rule"),
    ).toHaveText("Take all of these");
    // A group with a choice inside never says "Take all of these": Data
    // Programming is (COMP SCI 220 or 300) and COMP SCI 320.
    const programming = groups.filter({ hasText: "Data Programming" });
    await expect(programming.locator(".rule")).toHaveText("Take both");
    await expect(programming.locator("[data-major-one-of]")).toHaveCount(1);
    await expect(page.locator("[data-major-requirements] .or")).toHaveCount(0);
    // Data Ethics is pieced together from two groups, so the order gives
    // it one choice and never fixes one of its courses.
    const order = page.locator("[data-major-order]");
    await expect(
      order.locator(".subject-chip").filter({ hasText: "L I S 461" }),
    ).toHaveCount(0);
    await expect(
      order.locator("[data-major-slot]").filter({ hasText: "Data Ethics" }),
    ).toHaveCount(1);
    // A group we couldn't read shows no rows, only its folded courses.
    const unread = groups.filter({
      hasText: "We couldn't find a number for this list in the catalog",
    });
    await expect(unread.first()).toBeVisible();
    // It says so once, linking the major's catalog page.
    await expect(
      unread.first().getByRole("link", {
        name: "course catalog",
      }),
    ).toHaveAttribute("href", /\.pdf#page=\d+$/);
    await expect(
      unread.first().getByText(/couldn't find a number/),
    ).toHaveCount(1);
    await expect(unread.locator(":scope > .lines")).toHaveCount(0);
    await expect(unread.locator("[data-major-slot]")).toHaveCount(0);
  });

  test("courses taken together are one boxed choice", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.goto("/majors/economics-ba");
    const math = page
      .locator("[data-major-group]")
      .filter({ hasText: "Mathematics" })
      .first();
    await expect(math.locator(".line")).toHaveCount(3);
    const pairs = math.locator("[data-major-all-of]");
    await expect(pairs).toHaveCount(2);
    await expect(pairs.first()).toContainText("MATH 213");
  });

  test("an overview links each requirement, and the order covers choices", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.goto("/majors/data-science-bs");
    const overview = page.locator("[data-major-overview]");
    await expect(overview).toContainText(
      "Foundational math courses: MATH 221 and MATH 222",
    );
    await expect(overview).toContainText("Linear Algebra: 1 of 5 courses");
    await overview.getByRole("link", { name: "Linear Algebra" }).click();
    await expect(page).toHaveURL(/#group-\d+$/);
    await expect(page.locator(":target")).toContainText("Pick one");

    const order = page.locator("[data-major-order]");
    await expect(order).toContainText("Year 1 Fall");
    await expect(order).toContainText(
      "This shows only this major's courses. Each comes after the other major courses it needs first, but not after courses from outside the major.",
    );
    await expect(
      order.locator("[data-major-slot]").filter({ hasText: "Linear Algebra" }),
    ).toHaveAttribute("href", /^#group-\d+$/);
  });

  test("a long choice shows its 3 most taken courses, then all of them", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.goto("/majors/economics-ba");
    const statistics = page
      .locator("[data-major-group]")
      .filter({ hasText: "Statistics" })
      .first();
    await expect(statistics.locator(":scope > .lines > .line")).toHaveCount(3);
    const more = statistics.locator("details.more");
    await expect(more.locator("summary")).toHaveText("Show all 8");
    await more.locator("summary").click();
    await expect(more.locator(".line")).toHaveCount(5);
  });

  test("Show all is a 44px target", async ({ page, context, baseURL }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.goto("/majors/economics-ba");
    const box = await page
      .locator("details.more summary")
      .first()
      .boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });

  test("a phone never scrolls sideways, even for long cross-listings", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.setViewportSize({ width: 375, height: 812 });
    for (const path of ["/majors", "/majors/biology-bs-l-s"]) {
      await page.goto(path);
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(width, path).toBeLessThanOrEqual(375);
    }
  });

  for (const [name, width] of [
    ["phone", 375],
    ["laptop", 1440],
    ["wide desktop", 2000],
  ] as const) {
    test(`a course's code never runs into its title on a ${name}`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "mg_labs", value: "majors", url: baseURL ?? "" },
      ]);
      await page.setViewportSize({ width, height: 900 });
      for (const path of [
        "/majors/computer-sciences-ba",
        "/majors/biology-bs-l-s",
      ]) {
        await page.goto(path);
        // Every course row on the page, folded ones too: a card's code and
        // name, and a course Madgrades has no page for. Each line box of the
        // code is checked against each of the title's, since on a phone the
        // two share one inline flow and the title's own box spans them both.
        const { checked, overlaps } = await page.evaluate(() => {
          for (const more of document.querySelectorAll("details.more")) {
            more.setAttribute("open", "");
          }
          const pairs = [
            ...document.querySelectorAll(
              "[data-major-group] .directory-row, [data-major-group] .unlisted",
            ),
          ].map((row) => [
            row.querySelector("[data-row-code], .unlisted-code"),
            row.querySelector("[data-row-name], .unlisted-title"),
          ]);
          const meets = (a: DOMRect, b: DOMRect) =>
            a.right > b.left + 0.5 &&
            b.right > a.left + 0.5 &&
            a.bottom > b.top + 0.5 &&
            b.bottom > a.top + 0.5;
          const found: string[] = [];
          let count = 0;
          for (const [code, title] of pairs) {
            if (
              code === null ||
              code === undefined ||
              title === null ||
              title === undefined
            ) {
              continue;
            }
            count++;
            const titleBoxes = [...title.getClientRects()];
            if (
              [...code.getClientRects()].some((a) =>
                titleBoxes.some((b) => meets(a, b)),
              )
            ) {
              found.push(code.textContent);
            }
          }
          return { checked: count, overlaps: found };
        });
        expect(checked, path).toBeGreaterThan(0);
        expect(overlaps, path).toEqual([]);
      }
    });
  }

  test("majors sharing a name are told apart, and names are never cut off", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/majors");
    await expect(page.locator('a[href="/majors/biology-bs-l-s"]')).toHaveText(
      /Biology, BS\s*College of Letters & Science/,
    );
    await expect(page.locator(".majors-directory")).not.toContainText("(L&S)");
    const individual = await page
      .locator('a[href^="/majors/individual-major-bs"]')
      .allInnerTexts();
    expect(new Set(individual).size).toBe(individual.length);
    expect(individual.join(" ")).toContain("School of Human Ecology");
    const cut = await page
      .locator(".index .name")
      .evaluateAll(
        (names) =>
          names.filter((name) => name.scrollWidth > name.clientWidth + 1)
            .length,
      );
    expect(cut).toBe(0);
  });

  test("an old major's link says so, and leads to the list and a search", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    const response = await page.goto("/majors/basket-weaving-ba");
    expect(response?.status()).toBe(404);
    const missing = page.locator("[data-major-not-found]");
    await expect(missing.locator("h1")).toHaveText(
      "This major isn't in UW-Madison's current course catalog",
    );
    await expect(
      missing.getByRole("searchbox", { name: "Search courses and subjects" }),
    ).toHaveValue("basket weaving");
    await missing.getByRole("link", { name: "See all majors" }).click();
    await expect(page).toHaveURL(/\/majors$/);
  });

  test("a program that isn't a major is not found", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "mg_labs", value: "majors", url: baseURL ?? "" },
    ]);
    const response = await page.goto("/majors/computer-sciences-certificate");
    expect(response?.status()).toBe(404);
  });
});

test.describe("major above the fold", { tag: "@journey:flags" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`the name, notice and overview fit the first ${name} screen`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "mg_labs", value: "majors", url: baseURL ?? "" },
      ]);
      await page.setViewportSize({ width, height });
      await page.goto(computerSciences);
      for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.locator("[data-major-notice]"),
        page.locator("[data-major-overview] li").first(),
      ]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
          height,
        );
      }
    });
  }
});
