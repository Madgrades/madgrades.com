import {
  devices,
  expect,
  test,
  type Browser,
  type Page,
} from "@playwright/test";

// The phone search layouts, in Chromium (as on Android) and WebKit (as on
// iOS), with the beta bar above the header. A shorter viewport after focus
// stands in for the on-screen keyboard. In each, the box stays where the
// visitor can see it, nothing draws over it, and the suggestions start
// right under it and scroll inside their own area.

/** Most the gap from the box's bottom to the suggestions may be, in px. */
const maxGap = 12;

/** The beta's one-time welcome would cover the page; it has been seen. */
async function skipWelcome(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("madgrades.betaWelcome.v1", "shown");
    } catch {
      // Storage off: the welcome then opens, and the test says so.
    }
  });
}

interface Layout {
  readonly inputTop: number;
  readonly inputBottom: number;
  readonly resultsTop: number;
  readonly resultsBottom: number;
  readonly viewportHeight: number;
  readonly inputOnTop: boolean;
  readonly resultsScroll: boolean;
}

/** Where the open box and its suggestions are drawn on screen. */
async function layoutOf(page: Page, form: string): Promise<Layout> {
  return page.evaluate((selector) => {
    const box = document.querySelector<HTMLInputElement>(
      `${selector} .search-box-input`,
    );
    const results = document.querySelector<HTMLElement>(
      `${selector} .search-box-results`,
    );
    if (box === null || results === null) {
      throw new Error(`No search box in ${selector}.`);
    }
    const input = box.getBoundingClientRect();
    const list = results.getBoundingClientRect();
    const hit = document.elementFromPoint(
      input.left + input.width / 2,
      input.top + input.height / 2,
    );
    const style = getComputedStyle(results);
    return {
      inputTop: input.top,
      inputBottom: input.bottom,
      resultsTop: list.top,
      resultsBottom: list.bottom,
      viewportHeight: window.visualViewport?.height ?? window.innerHeight,
      inputOnTop: hit === box || box.contains(hit),
      resultsScroll: style.overflowY === "auto" || style.overflowY === "scroll",
    };
  }, form);
}

/** The box is fully on screen, uncovered, with the suggestions under it. */
function expectBoxOnTop(layout: Layout, gapFrom: number): void {
  expect(layout.inputTop).toBeGreaterThanOrEqual(0);
  expect(layout.inputBottom).toBeLessThanOrEqual(layout.viewportHeight);
  expect(layout.inputOnTop).toBe(true);
  expect(layout.resultsTop).toBeGreaterThanOrEqual(layout.inputBottom);
  expect(layout.resultsTop - gapFrom).toBeLessThanOrEqual(maxGap);
  expect(layout.resultsScroll).toBe(true);
  // The list ends at the visible bottom (above the keyboard), not past it.
  expect(layout.resultsBottom).toBeLessThanOrEqual(layout.viewportHeight + 1);
}

/** Bottom of the dark strip that holds the box (its padding included). */
async function barBottom(page: Page, selector: string): Promise<number> {
  return page
    .locator(selector)
    .evaluate((el) => el.getBoundingClientRect().bottom);
}

const browsers = [
  { browserName: "chromium", device: devices["Pixel 7"] },
  { browserName: "webkit", device: devices["iPhone 13"] },
] as const;

type Device = (typeof browsers)[number]["device"];

// The owner's reports were in dark mode; both looks share the layout.
const schemes = ["light", "dark"] as const;
type ColorScheme = (typeof schemes)[number];

/** A phone page in the named engine, beside the project's own browser. */
async function phonePage(
  browser: Browser,
  device: Device,
  baseURL: string | undefined,
  colorScheme: ColorScheme,
): Promise<Page> {
  const options = {
    colorScheme,
    viewport: device.viewport,
    userAgent: device.userAgent,
    deviceScaleFactor: device.deviceScaleFactor,
    isMobile: device.isMobile,
    hasTouch: device.hasTouch,
  };
  const context = await browser.newContext(
    baseURL === undefined ? options : { ...options, baseURL },
  );
  const page = await context.newPage();
  await skipWelcome(page);
  return page;
}

// Phones only; the desktop project would run the same thing again.
test.skip(({ isMobile }) => !isMobile, "one run per engine");

for (const { browserName, device } of browsers) {
  for (const scheme of schemes) {
    test.describe(
      `phone search layout in ${browserName}, ${scheme}`,
      { tag: "@journey:search" },
      () => {
        let browser: Browser;
        test.beforeAll(
          async ({ playwright, browser: projectBrowser }, info) => {
            // The config's Chromium-only host rules would stop WebKit starting.
            browser =
              browserName === "chromium" || info.project.name !== "phone"
                ? projectBrowser
                : await playwright[browserName].launch({ args: [] });
          },
        );
        test.afterAll(async ({ browser: projectBrowser }) => {
          if (browser !== projectBrowser) {
            await browser.close();
          }
        });

        for (const scrolled of [false, true]) {
          test(`the home box's sheet keeps the box above its suggestions${scrolled ? " with the beta bar scrolled away" : ""}`, async ({
            baseURL,
          }) => {
            const page = await phonePage(browser, device, baseURL, scheme);
            await page.goto("/?beta=1");
            await expect(page.locator("[data-beta-banner]")).toBeVisible();
            if (scrolled) {
              await page.evaluate(() => {
                window.scrollTo(0, 200);
              });
            }
            const box = page.locator(".search-box-hero .search-box-input");
            // Typed before the island hydrates, the text gets no suggestions.
            await expect(
              page.locator("astro-island:not([ssr]) .search-box-hero"),
            ).toBeAttached();
            await box.tap();
            await box.pressSequentially("algorithms");
            await expect(page.getByRole("option").first()).toBeVisible();
            await expect(page.locator(".search-box-hero")).toHaveClass(
              /is-focused/,
            );

            const bar = ".search-box-hero .search-box-bar";
            expectBoxOnTop(
              await layoutOf(page, ".search-box-hero"),
              await barBottom(page, bar),
            );

            // The keyboard opens.
            await page.setViewportSize({
              width: device.viewport.width,
              height: 400,
            });
            await expect
              .poll(
                async () =>
                  (await layoutOf(page, ".search-box-hero")).resultsBottom,
              )
              .toBeLessThanOrEqual(401);
            expectBoxOnTop(
              await layoutOf(page, ".search-box-hero"),
              await barBottom(page, bar),
            );

            // More typing while the keyboard is up.
            await box.pressSequentially(" i");
            await expect(page.getByRole("option").first()).toBeVisible();
            expectBoxOnTop(
              await layoutOf(page, ".search-box-hero"),
              await barBottom(page, bar),
            );

            // And it closes again.
            await page.setViewportSize(device.viewport);
            await expect
              .poll(
                async () =>
                  (await layoutOf(page, ".search-box-hero")).resultsBottom,
              )
              .toBeGreaterThan(500);
            expectBoxOnTop(
              await layoutOf(page, ".search-box-hero"),
              await barBottom(page, bar),
            );
          });
        }

        for (const scrolled of [false, true]) {
          test(`the search page's header box stays above its suggestions${scrolled ? " after scrolling" : " with the beta bar showing"}`, async ({
            baseURL,
          }) => {
            const page = await phonePage(browser, device, baseURL, scheme);
            await page.goto("/search?query=algorithms&beta=1");
            await expect(page.locator("[data-beta-banner]")).toBeVisible();
            if (scrolled) {
              await page.evaluate(() => {
                window.scrollTo(0, 300);
              });
            }
            const header = ".site-header";
            const box = page.locator(`${header} .search-box-input`);
            await expect(
              page.locator(
                `${header} astro-island:not([ssr]) .search-box-input`,
              ),
            ).toBeAttached();
            await box.tap();
            await box.fill("");
            await box.pressSequentially("algorithms");
            await expect(page.getByRole("option").first()).toBeVisible();
            expectBoxOnTop(
              await layoutOf(page, header),
              await barBottom(page, header),
            );

            await page.setViewportSize({
              width: device.viewport.width,
              height: 400,
            });
            await expect
              .poll(async () => (await layoutOf(page, header)).resultsBottom)
              .toBeLessThanOrEqual(401);
            expectBoxOnTop(
              await layoutOf(page, header),
              await barBottom(page, header),
            );
          });
        }
      },
    );
  }
}

test.describe(
  "slow-load phone search races",
  { tag: "@journey:search" },
  () => {
    test("text typed into the home box before hydration opens the phone sheet", async ({
      page,
    }) => {
      await skipWelcome(page);
      let releaseScripts!: () => void;
      const scriptsHeld = new Promise<void>((resolve) => {
        releaseScripts = resolve;
      });
      await page.route(/\/_astro\/.*\.js(\?|$)/, async (route) => {
        await scriptsHeld;
        await route.continue();
      });

      await page.goto("/?beta=1", { waitUntil: "commit" });
      await expect(
        page.locator("astro-island[ssr] .search-box-hero"),
      ).toBeAttached();

      const box = page.locator(".search-box-hero .search-box-input");
      await box.tap();
      await box.pressSequentially("algorithms");

      releaseScripts();
      await expect(
        page.locator("astro-island:not([ssr]) .search-box-hero"),
      ).toBeAttached();
      await expect(page.getByRole("option").first()).toBeVisible();
      await expect(page.locator(".search-box-hero")).toHaveClass(/is-focused/);

      const bar = ".search-box-hero .search-box-bar";
      expectBoxOnTop(
        await layoutOf(page, ".search-box-hero"),
        await barBottom(page, bar),
      );
    });

    test("the beta welcome does not open over the phone search sheet on a slow first load", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        localStorage.removeItem("madgrades.betaWelcome.v1");
      });
      let releaseScripts!: () => void;
      const scriptsHeld = new Promise<void>((resolve) => {
        releaseScripts = resolve;
      });
      await page.route(/\/_astro\/.*\.js(\?|$)/, async (route) => {
        await scriptsHeld;
        await route.continue();
      });

      await page.goto("/?beta=1", { waitUntil: "commit" });
      const box = page.locator(".search-box-hero .search-box-input");
      await expect(box).toBeVisible();
      await box.tap();

      releaseScripts();
      // Both the page-corner controller and the search island finish loading.
      await expect(page.locator("a[data-page-corner]")).toBeVisible();
      await expect(
        page.locator("astro-island:not([ssr]) .search-box-hero"),
      ).toBeAttached();

      await expect(page.locator("dialog[data-peel]")).toBeHidden();
      await expect(page.locator(".search-box-hero")).toHaveClass(/is-focused/);
      expect(
        await page.evaluate(() =>
          localStorage.getItem("madgrades.betaWelcome.v1"),
        ),
      ).toBeNull();
    });
  },
);
