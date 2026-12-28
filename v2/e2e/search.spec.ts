import { expect, test, type Page } from "@playwright/test";
import { filter } from "./option-select.ts";

/** On a phone the filters form is in a sheet; opens it there. */
async function showFilters(page: Page, phone: boolean): Promise<void> {
  if (phone) {
    await page.getByRole("button", { name: /^Filters/ }).click();
    await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
  }
}

test.describe("search", { tag: "@journey:search" }, () => {
  test("suggests courses as you type and opens one", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("combobox");
    await box.fill("algorithms");
    const suggestion = page.getByRole("option").first();
    await expect(suggestion).toBeVisible();
    await expect(
      suggestion.locator(".search-box-live-bar, .grade-spark rect"),
    ).toHaveCount(7);
    // Suggestions never rank by GPA: a level, no GPA badge.
    await expect(suggestion).not.toContainText(/\d\.\d\d/);
    await suggestion.click();
    await expect(page).toHaveURL(/\/courses\/[a-z]{4,5}\/[a-z0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("suggestion titles wrap, never cut, with the spark column in line", async ({
    page,
  }) => {
    await page.goto("/");
    const box = page.getByRole("combobox");
    for (const query of ["introduction", "topics", "math"]) {
      await box.fill(query);
      await expect(
        page.locator(".search-box-option-wrap").first(),
      ).toBeVisible();
      const problems = await page.evaluate(() => {
        const found: string[] = [];
        const titles = document.querySelectorAll(
          ".search-box-title, .search-box-live-title",
        );
        for (const title of titles) {
          if (title.scrollWidth > title.clientWidth + 1) {
            found.push(`cut: ${title.textContent}`);
          }
        }
        for (const row of document.querySelectorAll(
          ".search-box-option-wrap",
        )) {
          const link = row.querySelector("a")?.getBoundingClientRect();
          const spark = row
            .querySelector(".search-box-spark-btn")
            ?.getBoundingClientRect();
          if (
            link !== undefined &&
            spark !== undefined &&
            (Math.abs(link.top - spark.top) > 1 ||
              Math.abs(link.bottom - spark.bottom) > 1)
          ) {
            found.push(`spark out of line: ${row.textContent}`);
          }
        }
        return found;
      });
      expect(problems, query).toEqual([]);
    }
  });

  test("searching lists course cards with a count and keeps the query in the URL", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("combobox").fill("introduction");
    await page.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/search\?query=introduction/);
    await expect(
      page.getByText(/^[\d,]+ courses for “introduction”$/),
    ).toBeVisible();
    await expect(page.locator(".course-card")).toHaveCount(25);
    // The whole card opens the course, not just its title, as on v1.
    const first = page.locator(".course-card").first();
    // On a phone the first card starts below the fold, and a click outside
    // the viewport lands on nothing.
    await first.scrollIntoViewIfNeeded();
    const box = await first.boundingBox();
    if (box === null) {
      throw new Error("The first card has no box.");
    }
    await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
    await expect(page).toHaveURL(/\/courses\//);
  });

  test("sorting and paging stay in the URL", async ({ page }, info) => {
    await page.goto("/search?query=chemistry&sort=number&order=asc");
    await expect(page.locator(".course-card").first()).toBeVisible();
    await page.getByRole("link", { name: "Page 2", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await showFilters(page, info.project.name === "phone");
    await page.getByText("Number (highest first)", { exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/sort=number/);
    await expect(page).toHaveURL(/order=desc/);
  });

  test("words with a subject filter search within it, sorted by number", async ({
    page,
  }) => {
    await page.goto(
      "/search?query=introduction&subjects%5B%5D=600&sort=number&order=desc",
    );
    const numbers = await page.locator(".course-card .codes").allInnerTexts();
    expect(numbers.length).toBeGreaterThan(1);
    expect(numbers.every((codes) => codes.includes("MATH"))).toBe(true);
    const parsed = numbers.map((codes) =>
      Number(/MATH (\d+)/.exec(codes)?.[1]),
    );
    expect(parsed).toEqual([...parsed].sort((a, b) => b - a));
  });

  test("Clear drops the filters and keeps the words", async ({
    page,
  }, info) => {
    await page.goto("/search?query=calculus&subjects%5B%5D=600");
    await showFilters(page, info.project.name === "phone");
    await expect(
      page.getByRole("button", { name: "Remove Mathematics" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Clear (1)", exact: true }).click();
    await expect(page).toHaveURL(/query=calculus/);
    await expect(page).not.toHaveURL(/subjects/);
    await expect(page.locator(".course-card").first()).toBeVisible();
  });

  test("picking a subject and applying keeps the words", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "the phone journey covers it");
    await page.goto("/search?query=introduction");
    const subjects = page
      .getByRole("combobox", { name: "Subjects" })
      .and(page.locator("input"));
    await filter(subjects, "Mathematics");
    await page.getByRole("option", { name: "Mathematics" }).first().click();
    await expect(page).not.toHaveURL(/subjects=600/);
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/subjects=600/);
    await expect(page).toHaveURL(/query=introduction/);
    await expect(
      page.getByRole("link", { name: "Remove filter Mathematics" }),
    ).toBeVisible();
  });

  test("a picked filter keeps Apply in view, and Back unpicks it", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "the sheet pins its own button");
    await page.setViewportSize({ width: 1440, height: 500 });
    await page.goto("/search?query=introduction");
    const apply = page.getByRole("button", { name: "Apply filters" });
    const level = page.getByRole("checkbox", { name: "200s" });
    const offered = page.getByRole("radio", { name: "Any time" });
    await level.scrollIntoViewIfNeeded();
    await level.check({ force: true });
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
    await expect(page.locator("form.search-filters")).toHaveAttribute(
      "data-dirty",
      "true",
    );
    await expect(apply).toBeInViewport({ ratio: 1 });
    await apply.click();
    await expect(page).toHaveURL(/level=200/);
    await page.goBack();
    await expect(page).not.toHaveURL(/level=200/);
    await expect(level).not.toBeChecked();
    await expect(offered).toBeChecked();
  });

  test("suggestions answer a query of more words than the API takes", async ({
    request,
  }) => {
    const words = "one two three four five six seven eight nine ten eleven";
    const response = await request.get(
      `/suggest?query=${encodeURIComponent(words)}`,
    );
    expect(response.status()).toBe(200);
  });

  test("on a phone the results come first and the filters open in a sheet", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    await page.goto("/search?query=introduction");
    const viewport = page.viewportSize()?.height ?? 0;
    const first = await page.locator(".course-card").first().boundingBox();
    expect(first?.y ?? Infinity).toBeLessThan(viewport / 2);
    await expect(
      page.getByRole("button", { name: "Filters", exact: true }),
    ).toBeVisible();

    await showFilters(page, true);
    const sheet = page.getByRole("dialog", { name: "Filters" });
    const subjects = sheet
      .getByRole("combobox", { name: "Subjects" })
      .and(page.locator("input"));
    await filter(subjects, "Mathematics");
    // Picking stays in the sheet until Apply filters is tapped.
    await sheet.getByRole("option", { name: "Mathematics" }).first().click();
    await expect(sheet).toBeVisible();
    await expect(page).not.toHaveURL(/subjects=600/);
    await sheet.getByRole("button", { name: "Apply filters" }).click();

    await expect(page).toHaveURL(/subjects=600/);
    await expect(page).toHaveURL(/query=introduction/);
    await expect(sheet).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Filters 1 filter on" }),
    ).toBeVisible();
    const codes = await page.locator(".course-card .codes").allInnerTexts();
    expect(codes.length).toBeGreaterThan(0);
    expect(codes.every((c) => c.includes("MATH"))).toBe(true);

    await page.getByRole("link", { name: "Remove filter Mathematics" }).click();
    await expect(page).not.toHaveURL(/subjects/);
    await expect(page).toHaveURL(/query=introduction/);
    await expect(
      page.getByRole("button", { name: "Filters", exact: true }),
    ).toBeVisible();
  });

  test("on a phone the sheet closes with its button and Escape", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    await page.goto("/search?query=introduction&subjects%5B0%5D=600");
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await showFilters(page, true);
    await page.getByRole("button", { name: "Close filters" }).click();
    await expect(sheet).toBeHidden();
    await showFilters(page, true);
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    expect(page.url()).toContain("subjects%5B0%5D=600");
  });

  test("on a wide screen the filters stay in the sidebar", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "wide layout only");
    await page.goto("/search?query=introduction&subjects=600");
    await expect(
      page.locator("aside").getByRole("heading", { name: "Filters" }),
    ).toBeVisible();
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Filters/ })).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Remove Mathematics" }),
    ).toBeVisible();
  });

  test("the search page's header box keeps the query and the filters", async ({
    page,
  }) => {
    await page.goto("/search?query=introduction&subjects=600");
    const box = page.locator("header").getByRole("combobox", {
      name: "Search courses",
    });
    await expect(box).toHaveValue("introduction");
    await expect(box).not.toBeFocused();
    await box.fill("number theory");
    await box.press("Enter");
    await expect(page).toHaveURL(/query=number\+theory/);
    await expect(page).toHaveURL(/subjects=600/);
  });

  test("an empty search page focuses its box", async ({ page }) => {
    await page.goto("/search");
    await expect(
      page.locator("header").getByRole("combobox", { name: "Search courses" }),
    ).toBeFocused();
  });

  test("on a phone the search page's bar stays on screen", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    await page.goto("/search?query=introduction");
    await page.mouse.wheel(0, 1500);
    await expect
      .poll(async () => (await page.locator("header").boundingBox())?.y)
      .toBe(0);
  });

  test("on a phone other pages open search full screen from an icon", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    await page.goto("/subjects");
    await page.getByRole("link", { name: "Search courses" }).click();
    const view = page.getByRole("dialog", { name: "Search courses" });
    await expect(view).toBeVisible();
    const box = view.getByRole("combobox", { name: "Search courses" });
    await expect(box).toBeFocused();
    await box.fill("algorithms");
    await expect(view.getByRole("option").first()).toBeVisible();
    await view.getByRole("button", { name: "Close search" }).click();
    await expect(view).toBeHidden();
  });

  test("result cards show what confirms the course, not a GPA", async ({
    page,
  }) => {
    await page.goto("/search?query=algorithms");
    const card = page.locator(".course-card", {
      hasText: "Introduction to Algorithms",
    });
    await expect(card).not.toContainText("-level");
    await expect(card.getByText(/students graded\/yr$/)).toBeVisible();
    await expect(
      card.getByRole("img", {
        name: /^Grade distribution: A \d+%/,
      }),
    ).toBeVisible();
    await expect(card).not.toContainText("GPA");
  });

  test("suggestions offer matching subjects and instructors", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "the phone opens search first");
    await page.goto("/subjects");
    const box = page
      .locator("header")
      .getByRole("combobox", { name: "Search courses" });
    await box.fill("renault");
    const instructors = page.getByRole("group", { name: "Instructors" });
    await expect(instructors).toBeVisible();
    await instructors.getByRole("option", { name: /MARC RENAULT/ }).click();
    await expect(page).toHaveURL(/\/instructors\/[a-z]+/);
  });

  test("on a phone the matched subjects are one line that scrolls sideways", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    await page.goto("/search?query=psych");
    const subjects = page.getByRole("navigation", { name: "Subjects" });
    const links = subjects.getByRole("link");
    expect(await links.count()).toBeGreaterThan(1);
    const tops = await links.evaluateAll((all) =>
      all.map((link) => Math.round(link.getBoundingClientRect().top)),
    );
    expect(new Set(tops).size).toBe(1);
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  });

  test("a search names the subjects and instructors it matches", async ({
    page,
  }) => {
    await page.goto("/search?query=mathematics");
    const subjects = page.getByRole("navigation", { name: "Subjects" });
    await subjects
      .getByRole("link", { name: /Mathematics/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/subjects\/600/);

    await page.goto("/search?query=renault");
    await page
      .getByRole("navigation", { name: "Instructors" })
      .getByRole("link", { name: /MARC RENAULT/ })
      .click();
    await expect(page).toHaveURL(/\/instructors\/[a-z]+/);
  });

  test("without a query /search surfaces active graded courses and quick filters", async ({
    page,
  }, info) => {
    await page.goto("/search");
    const firstCard = page.locator(".course-card").first();
    await expect(firstCard).toBeVisible();
    await expect(
      firstCard.getByRole("img", {
        name: /^Grade distribution: A \d+%/,
      }),
    ).toBeVisible();
    await expect(page.locator(".cards")).not.toContainText(/\b[0-4]\.\d\d\b/);

    const quickNav = page.getByRole("navigation", { name: "Quick filters" });
    await expect(quickNav).toBeVisible();
    const pills = quickNav.getByRole("link");
    expect(await pills.count()).toBeGreaterThanOrEqual(6);
    const tops = await pills.evaluateAll((all) =>
      all.map((link) => Math.round(link.getBoundingClientRect().top)),
    );
    expect(new Set(tops).size).toBe(1);

    if (info.project.name === "phone") {
      const saveBtn = firstCard.locator("[data-shortlist-save]");
      const box = await saveBtn.boundingBox();
      expect(box?.width).toBeCloseTo(44, 0);
      expect(box?.height).toBeCloseTo(44, 0);
      const scrollWidth = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    }

    await quickNav.getByRole("link", { name: "200s", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?level=200/);
    await expect(
      quickNav.getByRole("link", { name: "200s", exact: true }),
    ).toHaveAttribute("aria-current", "true");
    // Active quick-filter pills are not repeated in FilterChips.
    await expect(
      page.getByRole("link", { name: "Remove filter 200s" }),
    ).toHaveCount(0);
    await expect(page.locator(".course-card").first()).toBeVisible();

    // Tapping another level pill combines it with the active level.
    await quickNav.getByRole("link", { name: "300s", exact: true }).click();
    await expect(page).toHaveURL(/level=200/);
    await expect(page).toHaveURL(/level=300/);
    await expect(
      quickNav.getByRole("link", { name: "200s", exact: true }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      quickNav.getByRole("link", { name: "300s", exact: true }),
    ).toHaveAttribute("aria-current", "true");

    // Tapping an active quick-filter pill removes only that level.
    await quickNav.getByRole("link", { name: "200s", exact: true }).click();
    await expect(page).not.toHaveURL(/level=200/);
    await expect(page).toHaveURL(/level=300/);
  });

  test("multiple levels and when offered apply together in one submit", async ({
    page,
  }, info) => {
    await page.goto("/search?subjects=600");
    await showFilters(page, info.project.name === "phone");
    const form = page.locator("form.search-filters");
    await form.getByText("200s", { exact: true }).click();
    await form.getByText("300s", { exact: true }).click();
    await form.getByText("Usually fall", { exact: true }).click();
    // Selecting filters does not reload until Apply filters is pressed.
    await expect(page).not.toHaveURL(/level=/);
    await expect(page).not.toHaveURL(/offering=/);

    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/level=200/);
    await expect(page).toHaveURL(/level=300/);
    await expect(page).toHaveURL(/offering=fall/);
    const quickNav = page.getByRole("navigation", { name: "Quick filters" });
    await expect(
      quickNav.getByRole("link", { name: "200s", exact: true }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      quickNav.getByRole("link", { name: "300s", exact: true }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      page.getByRole("link", { name: "Remove filter 200s" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Remove filter 300s" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Remove filter Usually fall" }),
    ).toBeVisible();

    await quickNav.getByRole("link", { name: "200s", exact: true }).click();
    await expect(page).not.toHaveURL(/level=200/);
    await expect(page).toHaveURL(/level=300/);
    await expect(page).toHaveURL(/offering=fall/);
  });

  test("typing in SearchBox uses one /suggest request instead of three", async ({
    page,
  }) => {
    const suggestRequests: string[] = [];
    page.on("request", (req) => {
      const path = new URL(req.url()).pathname;
      if (path === "/suggest" || path.startsWith("/suggest/")) {
        suggestRequests.push(path);
      }
    });

    await page.goto("/");
    const box = page.getByRole("combobox");
    await box.fill("renault");
    await expect(page.getByRole("option").first()).toBeVisible();

    expect(suggestRequests).toEqual(["/suggest"]);
  });

  test("highlights the matched instructor name with <mark> on course rows", async ({
    page,
  }) => {
    await page.goto("/search?query=renault");
    const mark = page.locator(".course-card .detail mark").first();
    await expect(mark).toBeVisible();
    await expect(mark).toHaveText(/renault/i);
  });

  test("clicking inside the header search dropdown does not dismiss it", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "desktop header dropdown only");
    await page.goto("/subjects");
    const box = page
      .locator("header")
      .getByRole("combobox", { name: "Search courses" });
    await box.fill("introduction");
    const listbox = page.locator("header .search-box-results");
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole("option").first()).toBeVisible();

    // Clicking the right edge (scrollbar area) of the listbox must keep it open.
    const rect = await listbox.boundingBox();
    expect(rect).not.toBeNull();
    if (rect !== null) {
      await page.mouse.move(rect.x + rect.width - 4, rect.y + 40);
      await page.mouse.down();
      await page.mouse.up();
    }
    await expect(listbox).toBeVisible();

    // Clicking outside the search box still closes it.
    await page.locator("main h1").click();
    await expect(listbox).toBeHidden();
  });

  test("SearchBox live preview labels and scopes grades to mg_range timeframe", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    const box = page.getByRole("combobox");
    await box.fill("algorithms");
    const live = page.locator(".search-box-live");
    await expect(live).toBeVisible();
    await expect(live).toContainText("All time");
    const allTimeText = await live.innerText();

    await context.addCookies([
      {
        name: "mg_range",
        value: "5y",
        url: page.url(),
      },
    ]);
    await page.reload();
    await page.getByRole("combobox").fill("algorithms");
    await expect(live).toBeVisible();
    await expect(live).toContainText("Last 5 yrs");
    const fiveYearText = await live.innerText();
    expect(fiveYearText).not.toBe(allTimeText);
  });

  test("shortlist picker shows spinner and skeleton rows immediately on keystroke", async ({
    page,
  }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/suggest*", async (route) => {
      await gate;
      await route.continue();
    });

    await page.goto("/shortlist");
    const input = page.getByRole("combobox", { name: "Add a course" });
    await input.fill("algorithms");

    await expect(page.locator(".shortlist-add-spinner")).toBeVisible();
    await expect(page.locator(".shortlist-add-skel-row")).toHaveCount(3);

    release();
    await expect(
      page.getByRole("option", { name: /Introduction to Algorithms/ }),
    ).toBeVisible();
    await expect(page.locator(".shortlist-add-skel-row")).toHaveCount(0);
  });

  test("a single tap on a course card cues row opens the course page", async ({
    page,
  }) => {
    await page.goto("/search");
    const firstCard = page.locator(".course-card").first();
    const expectedHref = await firstCard
      .locator("a.title")
      .getAttribute("href");
    expect(expectedHref).toMatch(/^\/courses\//);

    // Click the geometric center of the cues row (pointer-events: none passes
    // through to the stretched a.title::after link on the first tap).
    const box = await firstCard.locator(".course-cues").boundingBox();
    expect(box).not.toBeNull();
    if (box === null) {
      throw new Error("course cues row has no bounding box");
    }
    await Promise.all([
      page.waitForURL((url) => url.pathname === expectedHref),
      page.mouse.click(box.x + box.width / 2, box.y + box.height / 2),
    ]);
  });

  // The field's styles load with the page; only the results and open
  // states wait for the island's script. On a slow phone a tap before the
  // island hydrates must still find the styled box, not a bare input, and
  // a box that opens with words in it must already place its clear button.
  for (const path of ["/subjects", "/search?query=calculus"]) {
    test(`a tap before the search box hydrates finds it already styled on ${path}`, async ({
      page,
      browserName,
    }, info) => {
      test.skip(browserName !== "chromium", "throttles the CPU through CDP");
      const opener = page.getByRole("link", { name: "Search courses" });
      const looks = async (): Promise<string[]> => {
        if (info.project.name === "phone" && (await opener.isVisible())) {
          await opener.click();
        }
        const box = page.locator("header .search-box").first();
        const input = box.locator(".search-box-input");
        await expect(input).toBeVisible();
        return box.evaluate((el) => {
          const input = el.querySelector(".search-box-input");
          if (input === null) {
            return [];
          }
          const style = getComputedStyle(input);
          const field = input.getBoundingClientRect();
          const clear = el.querySelector(".search-box-clear");
          const button = clear?.getBoundingClientRect();
          return [
            style.height,
            style.borderRadius,
            style.backgroundColor,
            style.paddingLeft,
            style.paddingRight,
            style.fontSize,
            button === undefined
              ? "no clear button"
              : `clear at ${String(Math.round(button.left - field.left))}, ${String(Math.round(button.width))} wide`,
          ];
        });
      };

      await page.goto(path);
      await page.waitForFunction(() =>
        document.querySelector("header astro-island:not([ssr])"),
      );
      const hydrated = await looks();
      expect(hydrated.at(-1) === "no clear button").toBe(
        !path.includes("query"),
      );

      // The island's script never arrives, on a CPU six times slower.
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
      // Astro's island loader retries a failed import once, a second later,
      // with ?astro-retry=<time>; that request is blocked too, or on a busy
      // runner the island hydrates before the checks below run (#869).
      await page.route(/\/search-box\.[\w-]+\.js(\?|$)/, (route) =>
        route.abort(),
      );
      await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(await looks()).toEqual(hydrated);
      await expect(
        page.locator("header astro-island[ssr]").first(),
      ).toBeAttached();
      // And it is the designed box, not an unstyled input that both loads
      // happen to share: its padding is the site's own.
      const bare = await page.evaluate(() => {
        const input = document.createElement("input");
        input.type = "search";
        document.body.append(input);
        return getComputedStyle(input).paddingLeft;
      });
      expect(hydrated[3]).not.toBe(bare);
    });
  }
});
