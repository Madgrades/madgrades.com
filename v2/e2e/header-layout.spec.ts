import { expect, test, type Page } from "@playwright/test";

// One phone header on every page (docs/DESIGN.md, "Header", 2026-12-12):
// the menu button first on the left, at the same x everywhere; then the
// logo centred and the search button on the right, except on /search,
// whose box is the search: the logo icon follows the menu and the box
// fills the rest of the row. The rest of a page (Labs flags, the NEW bar,
// scrolling) never moves them.
const phone = { width: 375, height: 812 };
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
];
// The search page and the explore redirect to it.
const searchPages = ["/search", "/search?query=calculus", "/explore"];
// A Labs page, so it is only there with the flag on.
const prerequisites = "/courses/nzbq/psychology-of-personality/prerequisites";

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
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

const menu = ".site-header .menu-button";
const logo = ".site-header a.home";
const searchButton = ".site-header .search-open";
const searchBox = ".site-header .search-view input[name='query']";

/** The header's controls, left to right, as one comparable line. */
async function phoneRow(page: Page, path: string): Promise<string> {
  const response = await page.goto(path);
  expect(response?.status(), path).toBeLessThan(500);
  const m = await box(page, menu);
  const l = await box(page, logo);
  if (new URL(page.url()).pathname === "/search") {
    const s = await box(page, searchBox);
    expect(m.right, `${path}: logo after the menu`).toBeLessThanOrEqual(l.left);
    expect(l.right, `${path}: box after the logo`).toBeLessThan(s.left);
    await expect(page.locator(searchButton)).toHaveCount(0);
    return `menu ${m.left}..${m.right} | logo ${l.left} | box ..${s.right}`;
  }
  const s = await box(page, searchButton);
  const centre = (l.left + l.right) / 2;
  expect(
    Math.abs(centre - phone.width / 2),
    `${path}: logo centred`,
  ).toBeLessThanOrEqual(1);
  expect(m.right, `${path}: menu before the logo`).toBeLessThanOrEqual(l.left);
  expect(l.right, `${path}: search after the logo`).toBeLessThanOrEqual(s.left);
  return `menu ${m.left}..${m.right} | logo ${l.left}..${l.right} | search ${s.left}..${s.right}`;
}

async function rows(page: Page, paths: readonly string[]): Promise<string[]> {
  const out: string[] = [];
  for (const path of paths) {
    out.push(await phoneRow(page, path));
  }
  return out;
}

test.describe("phone header layout", { tag: "@journey:page-width" }, () => {
  test.use({ viewport: phone });

  test("is the same on every page", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "the phone header");
    const [first, ...rest] = await rows(page, [...pages, prerequisites]);
    // The prerequisites page is a 404 without its flag: still the same row.
    for (const row of rest) {
      expect(row).toBe(first);
    }
    const [search, ...others] = await rows(page, searchPages);
    for (const row of others) {
      expect(row).toBe(search);
    }
    // The menu is at the same x on the search page, and its box ends where
    // the search button does elsewhere.
    expect(search?.split(" | ")[0]).toBe(first?.split(" | ")[0]);
    expect(search?.split(" ..")[1]).toBe(first?.split("..").at(-1));
  });

  test("stays put with Labs flags on, the NEW bar and scrolling", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "the phone header");
    const course = pages[1] ?? "/";
    const search = searchPages[1] ?? "/search";
    const plain = await rows(page, [course, search]);
    const top = (await box(page, menu)).top;

    // The NEW bar moves the header down, never sideways; dismissed, the
    // header is back where it was.
    expect(
      await rows(page, [`${course}?rollout=1`, `${search}&rollout=1`]),
    ).toEqual(plain);
    await page.locator("[data-bar-dismiss]").click();
    expect((await box(page, menu)).top).toBe(top);

    // Scrolled, the search page's header is held at the top, same order.
    await page.mouse.wheel(0, 1500);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
    expect((await box(page, menu)).top).toBe(top);
    expect((await box(page, searchBox)).right).toBe(
      Number(plain[1]?.split("..").at(-1)),
    );

    await page.goto("/labs");
    for (const name of ["prerequisites", "gpa-trends"]) {
      const flag = page.locator(`[data-flag='${name}']`);
      await flag.getByRole("button", { name: "Turn on" }).click();
      await expect(flag).toHaveAttribute("data-flag-on", "");
    }
    expect(await rows(page, [course, search, prerequisites])).toEqual([
      ...plain,
      plain[0],
    ]);
  });
});

// Desktop keeps one bar too: the logo first, then the search box (not on
// the home page, which has its own) and the links, at the same x.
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
      seen.add(`${l.left} ${s.left}`);
    }
    expect([...seen]).toHaveLength(1);
  });
});
