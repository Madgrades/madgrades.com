import { expect, test, type Page } from "@playwright/test";
import { openFilters, pick, picker } from "./option-select.ts";
import {
  flagRegistry,
  type FlagDefinition,
} from "../src/site/flags/flag-registry.ts";

// COMP SCI 252 / E C E 252, cross-listed, so its heading has two chips and
// a title that wraps on a phone. In the e2e fixture (e2e/fixture/).
const computerEngineering =
  "/courses/ixjw/introduction-to-computer-engineering";
const algorithms = "/courses/gxsj/introduction-to-algorithms";
const bonner = "/instructors/wupnv/gage-bonner";

// Widened, so this still compiles while the registry has no Labs flag.
const labsNames = (flagRegistry as readonly FlagDefinition[]).flatMap((flag) =>
  flag.stage.kind === "labs" ? [flag.name] : [],
);

async function headerAndHeadingY(
  page: Page,
): Promise<{ header: number; heading: number }> {
  const header = await page.locator("header.site-header").boundingBox();
  const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(header).not.toBeNull();
  expect(heading).not.toBeNull();
  return { header: header?.height ?? -1, heading: heading?.y ?? -1 };
}

test.describe("course above the fold", { tag: "@journey:course" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["390x844", 390, 844],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`the name, GPA and whole grade chart fit the first ${name} screen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(computerEngineering);
      for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.locator(".course-heading .gpa"),
        page.locator("#grade-chart"),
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

test.describe(
  "course above the fold with Labs on",
  { tag: "@journey:course" },
  () => {
    // Nothing new goes between the title and the GPA (owner, 2026-12-11):
    // the Requisites and enrollment sections sit below the first screen's
    // title, GPA and grade chart, so turning them on moves none of them.
    test("the Labs sections move nothing on the first screen", async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      // The Labs line sits under the header's wordmark, so a flag adds no
      // bar of its own.
      const psych403 = "/courses/nzbq/psychology-of-personality?rollout=1";
      const tops = async () =>
        Promise.all(
          [
            page.getByRole("heading", { level: 1 }),
            page.locator(".course-heading .gpa"),
            page.locator("#grade-chart"),
          ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
        );
      await page.goto(psych403);
      await expect(page.locator("[data-course-requisites]")).toHaveCount(0);
      const off = await tops();
      await page
        .context()
        .addCookies([
          {
            name: "mg_labs",
            value: "enrollment-history_prerequisites",
            url: baseURL ?? "",
          },
        ]);
      await page.goto(psych403);
      await expect(page.locator("[data-course-requisites]")).toHaveCount(1);
      const on = await tops();
      on.forEach((y, index) => {
        expect(Math.abs(y - (off[index] ?? 0))).toBeLessThanOrEqual(4);
      });
    });
  },
);

test("Where to start leaves the subject's course list where it was", async ({
  page,
  baseURL,
}) => {
  // Labs features sit below the core content (owner, 2026-12-11).
  await page.setViewportSize({ width: 375, height: 812 });
  const math = "/subjects/600?rollout=1";
  const coursesTop = async () =>
    (await page.locator("#courses h2").first().boundingBox())?.y ?? -1;
  await page.goto(math);
  await expect(page.locator("[data-where-to-start]")).toHaveCount(0);
  const off = await coursesTop();
  await page
    .context()
    .addCookies([
      { name: "mg_labs", value: "where-to-start", url: baseURL ?? "" },
    ]);
  await page.goto(math);
  // Only a chip in the filter row is new; the list itself is unchanged.
  await expect(page.locator("[data-where-to-start-chip]")).toHaveCount(1);
  await expect(page.locator("[data-where-to-start]")).toHaveCount(0);
  expect(Math.abs((await coursesTop()) - off)).toBeLessThanOrEqual(4);
});

// PSYCH 202 has both Labs course tags in the fixture: UW's enrollment rank
// and the Guide's designations. Its all-time GPA also differs from its last
// 5 years', so its heading shows the "last 5 yrs" hint.
const psychology = "/courses/ngri/introduction-to-psychology";

test.describe(
  "course above the fold with Labs tags",
  { tag: "@journey:course" },
  () => {
    for (const [name, width, height] of [
      ["375x812", 375, 812],
      ["1366x768", 1366, 768],
    ] as const) {
      test(`the tags leave the GPA and grade chart where they are at ${name}`, async ({
        browser,
        baseURL,
      }) => {
        async function tops(
          flags: string,
        ): Promise<{ gpa: number; chart: number; tag: number }> {
          const context = await browser.newContext({
            viewport: { width, height },
          });
          if (flags !== "") {
            await context.addCookies([
              { name: "mg_labs", value: flags, url: baseURL ?? "" },
            ]);
          }
          const page = await context.newPage();
          await page.goto(psychology);
          // Each top is measured from the course heading's top, so the
          // click's scroll doesn't matter. The Labs line's own effect on the
          // header is "Labs flags above the fold" below.
          const top = async (selector: string): Promise<number> =>
            page
              .locator(selector)
              .first()
              .evaluate(
                (el) =>
                  el.getBoundingClientRect().top -
                  (document
                    .querySelector(".course-heading")
                    ?.getBoundingClientRect().top ?? 0),
              );
          const gpa = await top(".course-heading .gpa");
          const chart = await top("#grade-chart");
          let tag = -1;
          if (flags !== "") {
            tag = await top("[data-enrollment-rank]");
          }
          await context.close();
          return { gpa, chart, tag };
        }

        const off = await tops("");
        const on = await tops("enrollment-rank_catalog-tags");
        expect(off.gpa).toBeGreaterThan(0);
        expect(off.chart).toBeGreaterThan(off.gpa);
        expect(Math.abs(on.gpa - off.gpa)).toBeLessThanOrEqual(4);
        expect(Math.abs(on.chart - off.chart)).toBeLessThanOrEqual(4);
        // Nothing new above the GPA or the chart: the tags come after it.
        expect(on.tag).toBeGreaterThan(on.chart);
      });
    }
  },
);

test.describe("Labs flags above the fold", { tag: "@journey:course" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["900x768", 900, 768],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`turning Labs on moves nothing down at ${name}`, async ({
      page,
      context,
      baseURL,
    }) => {
      expect(labsNames, "the registry has a Labs flag").not.toHaveLength(0);
      await page.setViewportSize({ width, height });
      await page.goto(computerEngineering);
      await expect(page.locator("[data-experiments-pill]")).toHaveCount(0);
      const off = await headerAndHeadingY(page);

      await context.addCookies([
        { name: "mg_labs", value: labsNames.join("_"), url: baseURL ?? "" },
      ]);
      await page.goto(computerEngineering);
      const pill = page.getByRole("link", {
        name: `Labs ${labsNames.length}: ${labsNames.length} experiment${labsNames.length === 1 ? "" : "s"} on`,
      });
      await expect(pill).toBeVisible();
      await expect(pill).toHaveAttribute("href", "/labs");
      const on = await headerAndHeadingY(page);

      expect(Math.abs(on.header - off.header)).toBeLessThanOrEqual(2);
      expect(Math.abs(on.heading - off.heading)).toBeLessThanOrEqual(2);

      // The line sits under the wordmark, and its tap target runs from the
      // line to the header's bottom edge, at least 24px, clear of the logo
      // and the wordmark, so tapping the name or the logo goes home.
      const home = page.locator("header.site-header .home");
      const wordmark = await home.locator(".wordmark").boundingBox();
      const logo = await home.locator("svg").first().boundingBox();
      const text = await pill.locator(".labs-pill-inner").boundingBox();
      const target = await pill.boundingBox();
      const header = await page.locator("header.site-header").boundingBox();
      if (!wordmark || !logo || !text || !target || !header) {
        throw new Error("header, logo or Labs line not laid out");
      }
      expect(text.y).toBeGreaterThanOrEqual(wordmark.y + wordmark.height);
      expect(Math.abs(text.x - wordmark.x)).toBeLessThanOrEqual(2);
      expect(target.height).toBeGreaterThanOrEqual(24);
      expect(target.y).toBeGreaterThanOrEqual(
        wordmark.y + wordmark.height - 0.5,
      );
      expect(target.x).toBeGreaterThanOrEqual(logo.x + logo.width);
      expect(target.y + target.height).toBeLessThanOrEqual(
        header.y + header.height + 0.5,
      );
      // What a tap actually hits: the wordmark's bottom corners and the
      // logo's bottom go home, the line goes to Labs.
      const hits = await page.evaluate(
        (points) =>
          points.map(([x, y]) =>
            document.elementFromPoint(x, y)?.closest("a")?.getAttribute("href"),
          ),
        [
          [wordmark.x + 2, wordmark.y + wordmark.height - 1],
          [wordmark.x + wordmark.width - 2, wordmark.y + wordmark.height - 1],
          [logo.x + logo.width / 2, logo.y + logo.height - 1],
          [text.x + text.width / 2, text.y + text.height / 2],
        ] as const,
      );
      expect(hits).toEqual(["/", "/", "/", "/labs"]);
    });
  }

  // The search page hides the wordmark on phones; the line sits under the
  // logo there, and the two links must not cover each other.
  test("on the phone search page the Labs line leaves the logo link clear", async ({
    page,
    context,
    baseURL,
  }) => {
    expect(labsNames, "the registry has a Labs flag").not.toHaveLength(0);
    await page.setViewportSize({ width: 375, height: 812 });
    await context.addCookies([
      { name: "mg_labs", value: labsNames.join("_"), url: baseURL ?? "" },
    ]);
    await page.goto("/search?query=calculus");
    const home = await page.locator("header.site-header .home").boundingBox();
    const target = await page.locator("[data-experiments-pill]").boundingBox();
    const header = await page.locator("header.site-header").boundingBox();
    if (!home || !target || !header) {
      throw new Error("header, logo link or Labs line not laid out");
    }
    expect(header.height).toBe(60);
    expect(target.y).toBeGreaterThanOrEqual(home.y + home.height - 0.5);
    expect(target.height).toBeGreaterThanOrEqual(24);
    expect(target.y + target.height).toBeLessThanOrEqual(
      header.y + header.height + 0.5,
    );
  });

  // Between the phone layout and 1200px the desktop bar is tight; the Labs
  // line must never add sideways scroll there (#745 tracks what's left).
  for (const width of [1024, 1180]) {
    test(`turning Labs on adds no sideways scroll at ${String(width)}px`, async ({
      page,
      context,
      baseURL,
    }) => {
      expect(labsNames, "the registry has a Labs flag").not.toHaveLength(0);
      await page.setViewportSize({ width, height: 768 });
      const scrollWidth = (): Promise<number> =>
        page.evaluate(() => document.documentElement.scrollWidth);
      await page.goto(computerEngineering);
      const off = await scrollWidth();

      await context.addCookies([
        { name: "mg_labs", value: labsNames.join("_"), url: baseURL ?? "" },
      ]);
      await page.goto(computerEngineering);
      await expect(page.locator("[data-experiments-pill]")).toBeVisible();
      expect(await scrollWidth()).toBeLessThanOrEqual(off);
    });
  }
});

test.describe("subject above the fold", { tag: "@journey:course" }, () => {
  test("the name, GPA and whole grade chart fit a phone's first screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/subjects/266/computer-sciences");
    for (const locator of [
      page.getByRole("heading", { level: 1 }),
      page.locator(".subject-page .gpa"),
      page.locator("#grade-chart"),
    ]) {
      const box = await locator.boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        812,
      );
    }
  });
});

test.describe("instructor above the fold", { tag: "@journey:course" }, () => {
  test("the name and first course taught fit a phone's first screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(bonner);
    await expect(page.locator("#grade-chart")).toHaveCount(0);
    await expect(page.locator(".stat-badge")).toHaveCount(0);
    for (const locator of [
      page.getByRole("heading", { level: 1 }),
      page.locator(".course-card").first(),
    ]) {
      const box = await locator.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        812,
      );
    }
  });
});

test.describe("course filter sheet", { tag: "@journey:course" }, () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, "The sheet is the phone layout.");
  });

  test("Filters opens the pickers, Back closes them, a pick loads", async ({
    page,
  }) => {
    await page.goto(algorithms);
    const sheet = page.getByRole("dialog", { name: "Filters" });
    const semesters = picker(page, "Semesters");
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Semester" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Instructor" }),
    ).toBeVisible();

    // One Back closes the sheet and stays on the page.
    await openFilters(page);
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(algorithms);

    // The close button too.
    await openFilters(page);
    await page.getByRole("button", { name: "Close filters" }).click();
    await expect(sheet).toBeHidden();

    // A pick loads the selection, shown right in the filter strip.
    await pick(semesters, "Fall 2024");
    await expect(page).toHaveURL(/termCode=1252/);
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Fall 2024" })).toBeVisible();
    await expect(page.locator(".chart-card h2").first()).toHaveText(
      "Fall 2024, all instructors",
    );

    // The pick took the sheet's history entry: one Back is the course.
    await page.goBack();
    await expect(page).toHaveURL(algorithms);
    await expect(sheet).toBeHidden();
    await expect(semesters).toHaveValue("All semesters");
  });

  test("without JavaScript the filters are a plain form on the page", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 812 },
    });
    const page = await context.newPage();
    await page.goto(algorithms);
    await expect(page.getByRole("button", { name: "Semester" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Instructor" })).toBeHidden();
    const semesters = page.getByRole("combobox", { name: "Semesters" });
    await expect(semesters).toBeVisible();
    await semesters.selectOption({ label: "Fall 2024" });
    await page.getByRole("button", { name: "Show" }).click();
    await expect(page).toHaveURL(/termCode=1252/);
    await context.close();
  });
});

// Each language's hint, so a longer translation that wraps fails too.
const hintText: Readonly<Record<string, RegExp>> = {
  "en-US": /^\d\.\d\d last 5 yrs$/,
  es: /^\d,\d\d últ\. 5 años$/,
  "zh-CN": /^近 5 年 \d\.\d\d$/,
};

for (const [locale, text] of Object.entries(hintText)) {
  test.describe(
    `the 5-year GPA hint in ${locale}`,
    { tag: "@journey:course" },
    () => {
      test.use({ locale });

      for (const [name, width, height] of [
        ["320x640", 320, 640],
        ["375x812", 375, 812],
        ["412x915", 412, 915],
        ["1366x768", 1366, 768],
      ] as const) {
        test(`moves nothing down at ${name}`, async ({ page }) => {
          await page.setViewportSize({ width, height });
          await page.goto(psychology);
          // Measure in the page's own fonts: a wider fallback serif can wrap
          // the hint before they load.
          await page.evaluate(() => document.fonts.ready);
          // Fails, rather than passing on nothing, if the course loses
          // its hint.
          const hint = page.locator(".course-heading .drift-hint");
          await expect(hint).toHaveCount(1);
          await expect(hint).toBeVisible();
          const chart = page.locator("#grade-chart");
          const withHint = (await chart.boundingBox())?.y ?? -1;
          // The same heading, title wrap and all, without the hint.
          await hint.evaluate((el) => {
            el.remove();
          });
          const withoutHint = (await chart.boundingBox())?.y ?? -2;
          expect(withHint).toBe(withoutHint);
        });

        test(`stays whole and readable at ${name}`, async ({ page }) => {
          await page.setViewportSize({ width, height });
          await page.goto(psychology);
          // Measure in the page's own fonts: a wider fallback serif can wrap
          // the hint before they load.
          await page.evaluate(() => document.fonts.ready);
          const hint = page.locator(".course-heading .drift-hint");
          await expect(hint).toHaveText(text);
          // Not clipped: its box shows all its text, inside the page.
          const clipped = await hint.evaluate(
            (el) => el.scrollWidth > el.clientWidth,
          );
          expect(clipped).toBe(false);
          const box = await hint.boundingBox();
          expect((box?.x ?? -1) + (box?.width ?? Infinity)).toBeLessThanOrEqual(
            width,
          );
        });
      }
    },
  );
}

// The grade chart's header names its semesters and instructors. With no
// semester or instructor picked it is the first screen's, so it stays one
// line on a phone in every language and moves nothing down. A remembered
// timeframe (Last 10 yrs) or a custom range takes the semesters' place.
const scopeTitles: Readonly<
  Record<string, readonly (readonly [string, string])[]>
> = {
  "en-US": [
    ["", "All semesters, all instructors"],
    ["?range=10y", "Last 10 yrs, all instructors"],
    ["?from=1212&to=1244", "Custom range, all instructors"],
  ],
  es: [
    ["", "Todos los semestres y profesores"],
    ["?range=10y", "Últimos 10 años, todos los profesores"],
    ["?from=1212&to=1244", "Período elegido, todos los profesores"],
  ],
  "zh-CN": [
    ["", "所有学期，所有教师"],
    ["?range=10y", "近 10 年，所有教师"],
    ["?from=1212&to=1244", "自定义范围，所有教师"],
  ],
};

for (const [locale, cases] of Object.entries(scopeTitles)) {
  test.describe(
    `the grade chart header in ${locale}`,
    { tag: "@journey:course" },
    () => {
      test.use({ locale });

      for (const [query, text] of cases) {
        test(`"${text}" is one line at 375x812`, async ({ page }) => {
          await page.setViewportSize({ width: 375, height: 812 });
          await page.goto(`${algorithms}${query}`);
          const title = page.locator(".chart-card h2").first();
          await expect(title).toHaveText(text);
          // The serif is font-display: optional, so a load that misses it
          // keeps a wider fallback for the whole page. Load it, then reload
          // so the cached font draws the heading this test measures.
          await title.evaluate(async (el) => {
            const style = getComputedStyle(el);
            await document.fonts.load(
              `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
              el.textContent,
            );
          });
          await page.reload();
          await page.evaluate(() => document.fonts.ready);
          const lines = await title.evaluate((el) => {
            const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
            return Math.round(el.getBoundingClientRect().height / lineHeight);
          });
          expect(lines).toBe(1);
        });
      }
    },
  );
}
