import { expect, test, type Page } from "@playwright/test";

// One header layout on every page (docs/DESIGN.md, "Header", 2026-12-12).
// Phones: the menu button first on the left, at the same x everywhere; then
// the logo centred and the search button on the right, except on /search,
// whose box is the search: the logo icon follows the menu and the box fills
// the rest of the row, ending where the search button does elsewhere.
// Tablets: menu, logo, box. Labs flags, the NEW bar and scrolling never move
// any of them sideways. Runs on the hermetic stack (`?rollout=1` and the
// Labs page's buttons are local only).
// 360px is the most common Android width; 375px is where the wordmark and
// the shortlist button just fit together.
const phoneWidths = [320, 360, 375] as const;
const height = 812;
const pages = [
  "/",
  "/courses/gxsj/introduction-to-algorithms",
  "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  "/subjects/266/computer-sciences",
  "/instructors/vzghw/marc-renault",
  "/subjects",
  "/instructors",
  "/terms",
  "/terms/spring-2026",
  "/labs",
  "/about",
  "/shortlist",
  "/no-such-page",
  // v1's explore, which redirects to the subjects list.
  "/explore",
];
const course = "/courses/gxsj/introduction-to-algorithms";
const searchPages = ["/search", "/search?query=calculus"];
const search = "/search?query=calculus";
// A Labs page: there only with its flag on, a 404 otherwise.
const prerequisites = "/courses/nzbq/psychology-of-personality/prerequisites";
// The majors Labs pages.
const majorPage = "/majors/computer-sciences-bs";

const menu = ".site-header .menu-button";
const logo = ".site-header a.home";
const labsLine = ".site-header .labs-pill";
const searchButton = ".site-header .search-open";
const searchBox = ".site-header .search-view input[name='query']";
const shortlistButton = ".site-header .shortlist-phone";
const wordmark = ".site-header .wordmark";

/** Saves courses before any page loads, so the shortlist button shows. */
async function saveCourses(page: Page, count: number): Promise<void> {
  // Only the count matters to the header, so any valid codes do.
  const codes = Array.from({ length: count }, (_, i) => `test${String(i)}`);
  await page.addInitScript((saved) => {
    localStorage.setItem(
      "madgrades.shortlist.v1",
      JSON.stringify({ v: 1, codes: saved }),
    );
  }, codes);
}

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

/** The header's row, left to right; `search` is the button or the box. */
interface Row {
  readonly menu: Box;
  readonly logo: Box;
  readonly search: Box;
}

async function box(page: Page, selector: string): Promise<Box> {
  const element = page.locator(selector);
  await expect(element).toBeVisible();
  const b = await element.boundingBox();
  if (b === null) {
    throw new Error(`${selector} has no box on ${page.url()}`);
  }
  return {
    left: Math.round(b.x),
    right: Math.round(b.x + b.width),
    top: Math.round(b.y),
  };
}

/** Left and right edges only: the NEW bar may move the row down. */
function across(row: Row): string {
  return [row.menu, row.logo, row.search]
    .map((b) => `${String(b.left)}..${String(b.right)}`)
    .join(" | ");
}

async function phoneRow(page: Page, path: string): Promise<Row> {
  const response = await page.goto(path);
  expect(response?.status(), path).toBeLessThan(500);
  const width = page.viewportSize()?.width ?? 0;
  const row: Row = {
    menu: await box(page, menu),
    logo: await box(page, logo),
    search: await box(
      page,
      new URL(page.url()).pathname === "/search" ? searchBox : searchButton,
    ),
  };
  expect(row.menu.right, `${path}: logo after the menu`).toBeLessThanOrEqual(
    row.logo.left,
  );
  expect(row.logo.right, `${path}: search after the logo`).toBeLessThan(
    row.search.left,
  );
  if (new URL(page.url()).pathname === "/search") {
    await expect(page.locator(searchButton)).toHaveCount(0);
  } else {
    // The logo link (its tap target) is centred on the page.
    const centre = (row.logo.left + row.logo.right) / 2;
    expect(
      Math.abs(centre - width / 2),
      `${path}: logo centred`,
    ).toBeLessThanOrEqual(1);
  }
  return row;
}

async function rows(page: Page, paths: readonly string[]): Promise<Row[]> {
  const out: Row[] = [];
  for (const path of paths) {
    out.push(await phoneRow(page, path));
  }
  return out;
}

async function turnOnLabs(page: Page): Promise<void> {
  await page.goto("/labs");
  for (const name of ["prerequisites", "gpa-trends", "majors"]) {
    const flag = page.locator(`[data-flag='${name}']`);
    await flag.getByRole("button", { name: "Turn on" }).click();
    await expect(flag).toHaveAttribute("data-flag-on", "");
  }
}

for (const width of phoneWidths) {
  test.describe(
    `phone header layout at ${String(width)}px`,
    { tag: "@journey:page-width" },
    () => {
      test.use({ viewport: { width, height } });

      test("is the same on every page", async ({ page }, info) => {
        test.skip(info.project.name !== "phone", "the phone header");
        const [first, ...rest] = await rows(page, [...pages, prerequisites]);
        if (first === undefined) {
          throw new Error("no pages");
        }
        for (const row of rest) {
          expect(across(row)).toBe(across(first));
        }
        const [box0, ...boxes] = await rows(page, searchPages);
        if (box0 === undefined) {
          throw new Error("no search pages");
        }
        for (const row of boxes) {
          expect(across(row)).toBe(across(box0));
        }
        // The search page: the menu where it is everywhere, and the box
        // ending where the search button does.
        expect(box0.menu).toEqual(first.menu);
        expect(box0.search.right).toBe(first.search.right);
      });

      test("keeps the logo centred with a saved course", async ({
        page,
      }, info) => {
        test.skip(info.project.name !== "phone", "the phone header");
        const plain = await phoneRow(page, course);
        // A two-digit count, the widest badge.
        await saveCourses(page, 12);
        const check = async (path: string): Promise<void> => {
          // phoneRow checks the logo is centred and the order.
          const row = await phoneRow(page, path);
          const saved = await box(page, shortlistButton);
          await expect(page.locator(shortlistButton)).toContainText("12");
          expect(row.menu).toEqual(plain.menu);
          expect(row.search).toEqual(plain.search);
          // At 375px these hold with no pixel to spare: the guard on the fit.
          expect(saved.left, path).toBeGreaterThanOrEqual(row.logo.right);
          expect(saved.right, path).toBeLessThanOrEqual(row.search.left);
          // The full wordmark fits from 375px; below, the logo shows alone.
          await expect(page.locator(wordmark)).toBeVisible({
            visible: width >= 375,
          });
        };
        for (const path of [course, "/", "/subjects"]) {
          await check(path);
        }
        // With Labs on, the Labs line stays clear of the shortlist button.
        await turnOnLabs(page);
        for (const path of [course, "/"]) {
          await check(path);
          const labs = await box(page, labsLine);
          const saved = await box(page, shortlistButton);
          expect(labs.right, path).toBeLessThanOrEqual(saved.left);
        }
      });

      test("stays put with Labs flags on, the NEW bar and scrolling", async ({
        page,
      }, info) => {
        test.skip(info.project.name !== "phone", "the phone header");
        const plain = (await rows(page, [course, search])).map(across);
        const top = (await box(page, menu)).top;

        // The NEW bar moves the header down, never sideways; dismissed,
        // the header is back where it was.
        for (const path of [`${course}?rollout=1`, `${search}&rollout=1`]) {
          const row = await phoneRow(page, path);
          await expect(page.locator("[data-rollout-banner]")).toBeVisible();
          expect(row.menu.top).toBeGreaterThan(top);
          expect(across(row)).toBe(plain[path.startsWith(course) ? 0 : 1]);
        }
        await page.locator("[data-bar-dismiss]").click();
        await expect(page.locator("[data-rollout-banner]")).toBeHidden();
        expect((await box(page, menu)).top).toBe(top);

        // Scrolled, the search page's header is held at the top.
        await page.mouse.wheel(0, 1500);
        await expect
          .poll(() => page.evaluate(() => window.scrollY))
          .toBeGreaterThan(0);
        const stuck = await box(page, menu);
        expect(stuck.top).toBe(top);

        // The Labs line shows, and nothing moves.
        await turnOnLabs(page);
        for (const [i, path] of [course, search].entries()) {
          const row = await phoneRow(page, path);
          await expect(page.locator(labsLine)).toBeVisible();
          expect(across(row)).toBe(plain[i]);
        }
        const labsPage = await phoneRow(page, prerequisites);
        await expect(page.locator("h1")).toContainText("Prerequisites");
        expect(across(labsPage)).toBe(plain[0]);
        for (const path of ["/majors", majorPage]) {
          // Shares the page's cookies, so a 404 means the flag is off.
          expect((await page.request.get(path)).status(), path).toBe(200);
          expect(across(await phoneRow(page, path))).toBe(plain[0]);
        }
      });
    },
  );
}

test.describe("tablet header layout", { tag: "@journey:page-width" }, () => {
  test.use({ viewport: { width: 900, height: 700 } });

  test("is the menu, the logo, then the box on every page", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "one run is enough");
    const seen = new Set<string>();
    const paths = [...pages.slice(1), ...searchPages];
    // The same with a saved course, whose button is in the menu here.
    for (const [i, path] of [...paths, course].entries()) {
      if (i === paths.length) {
        await saveCourses(page, 2);
      }
      await page.goto(path);
      const m = await box(page, menu);
      const l = await box(page, logo);
      const s = await box(page, searchBox);
      expect(m.right, path).toBeLessThanOrEqual(l.left);
      expect(l.right, path).toBeLessThan(s.left);
      seen.add(`${String(m.left)} ${String(l.left)} ${String(s.left)}`);
    }
    expect([...seen]).toHaveLength(1);
  });
});

// Desktop: the logo first, then the search box (not on the home page, which
// has its own) and the links, at the same x on every page.
test.describe("desktop header layout", { tag: "@journey:page-width" }, () => {
  test("is the same on every page", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "the desktop header");
    const seen = new Set<string>();
    for (const path of [...pages.slice(1), ...searchPages]) {
      await page.goto(path);
      const l = await box(page, logo);
      const s = await box(page, searchBox);
      const n = await box(page, ".site-header nav.links");
      expect(l.right, path).toBeLessThan(s.left);
      expect(s.right, path).toBeLessThan(n.left);
      seen.add(`${String(l.left)} ${String(s.left)}`);
    }
    expect([...seen]).toHaveLength(1);
  });
});
