import { expect, test, type Page } from "@playwright/test";

interface LayoutShiftLike extends PerformanceEntry {
  readonly value: number;
  readonly hadRecentInput: boolean;
}

const installClsObserver = () => {
  const store = window as unknown as {
    __clsTotal: number;
    __clsUnfiltered: number;
  };
  store.__clsTotal = 0;
  store.__clsUnfiltered = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const shift = entry as LayoutShiftLike;
      store.__clsUnfiltered += shift.value;
      if (!shift.hadRecentInput) {
        store.__clsTotal += shift.value;
      }
    }
  }).observe({ type: "layout-shift", buffered: true });
};

async function measureCls(
  page: Page,
): Promise<{ cls: number; unfiltered: number }> {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const store = window as unknown as {
      __clsTotal?: number;
      __clsUnfiltered?: number;
    };
    return {
      cls: store.__clsTotal ?? 0,
      unfiltered: store.__clsUnfiltered ?? 0,
    };
  });
}

test.describe("seasonal ambiance modes", () => {
  const cases = [
    { season: "winter", label: "Snowfall" },
    { season: "spring", label: "Spring petals" },
    { season: "new-year", label: "New Year confetti" },
  ] as const;

  for (const { season, label } of cases) {
    test(`?season=${season} activates canvas and footer toggle with CLS = 0`, async ({
      page,
    }) => {
      await page.addInitScript(installClsObserver);
      const response = await page.goto(`/?season=${season}`);
      expect(response?.status()).toBe(200);

      const canvas = page.locator("[data-seasonal-canvas]");
      await expect(canvas).toHaveAttribute("data-season", season);
      await expect(canvas).toHaveAttribute("aria-hidden", "true");
      await expect(canvas).toHaveAttribute("data-seasonal-active", "true");
      await expect(canvas).toHaveCSS("pointer-events", "none");

      const toggle = page.locator("[data-seasonal-toggle]");
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveText(label);
      await expect(toggle).toHaveAttribute("aria-pressed", "true");

      const { cls, unfiltered } = await measureCls(page);
      expect(cls).toBeLessThan(0.001);
      expect(unfiltered).toBeLessThan(0.001);
    });
  }

  test("?season=off suppresses both canvas and footer toggle", async ({
    page,
  }) => {
    const response = await page.goto("/?season=off");
    expect(response?.status()).toBe(200);
    await expect(page.locator("[data-seasonal-canvas]")).toHaveCount(0);
    await expect(page.locator("[data-seasonal-toggle]")).toHaveCount(0);
  });

  test("footer toggle persists in localStorage with CLS = 0", async ({
    page,
  }) => {
    await page.goto("/?season=winter");
    const canvas = page.locator("[data-seasonal-canvas]");
    const toggle = page.locator("[data-seasonal-toggle]");

    await expect(canvas).toHaveAttribute("data-seasonal-active", "true");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(canvas).toHaveAttribute("data-seasonal-active", "false");
    expect(
      await page.evaluate(() => localStorage.getItem("madgrades-season-off")),
    ).toBe("1");

    // Reloading keeps the effect off without causing layout shift.
    await page.addInitScript(installClsObserver);
    await page.reload();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(canvas).toHaveAttribute("data-seasonal-active", "false");

    const { cls, unfiltered } = await measureCls(page);
    expect(cls).toBeLessThan(0.001);
    expect(unfiltered).toBeLessThan(0.001);

    // Clicking again re-enables the effect and remembers the explicit "on",
    // which wins over a default that starts winter snow off.
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(canvas).toHaveAttribute("data-seasonal-active", "true");
    expect(
      await page.evaluate(() => localStorage.getItem("madgrades-season-off")),
    ).toBe("0");
  });

  test("winter snow mounts hero drift on a child canvas inside .home-hero .search-box with CLS = 0", async ({
    page,
  }) => {
    await page.addInitScript(installClsObserver);
    await page.goto("/?season=winter");
    const canvas = page.locator("[data-seasonal-canvas]");
    await expect(canvas).toHaveAttribute("data-seasonal-active", "true");

    const heroCanvas = page.locator(
      ".home-hero .search-box > canvas[data-hero-snow-canvas]",
    );
    await expect(heroCanvas).toHaveCount(1);
    await expect(heroCanvas).toHaveAttribute("aria-hidden", "true");
    await expect(heroCanvas).toHaveCSS("position", "absolute");
    await expect(heroCanvas).toHaveCSS("pointer-events", "none");

    const { cls, unfiltered } = await measureCls(page);
    expect(cls).toBeLessThan(0.001);
    expect(unfiltered).toBeLessThan(0.001);

    // Turning seasonal effects off removes the hero child canvas too.
    await page.locator("[data-seasonal-toggle]").click();
    await expect(heroCanvas).toHaveCount(0);
  });

  test("winter snow settles on course page surfaces without layout shift or blocking clicks", async ({
    page,
  }) => {
    await page.addInitScript(installClsObserver);
    await page.goto("/courses/ngri/introduction-to-psychology?season=winter");
    const canvas = page.locator("[data-seasonal-canvas]");
    await expect(canvas).toHaveAttribute("data-seasonal-active", "true");

    // The lazily loaded ledges draw into small canvases in one layer.
    const ledges = page.locator("[data-snow-ledges] canvas");
    await expect(ledges.first()).toBeVisible();
    expect(await ledges.count()).toBeGreaterThan(3);
    await expect(page.locator("[data-snow-ledges]")).toHaveCSS(
      "pointer-events",
      "none",
    );

    // The bar under the snow still takes the click.
    const bar = page.locator(".grade-chart .bar").first();
    const box = await bar.boundingBox();
    expect(box).not.toBeNull();
    if (box !== null) {
      const hit = await page.evaluate(
        ({ x, y }) => document.elementFromPoint(x, y)?.className ?? "",
        { x: box.x + box.width / 2, y: box.y + 1 },
      );
      expect(hit).toContain("bar");
    }

    const { cls, unfiltered } = await measureCls(page);
    expect(cls).toBeLessThan(0.001);
    expect(unfiltered).toBeLessThan(0.001);

    await page.locator("[data-seasonal-toggle]").click();
    await expect(page.locator("[data-snow-ledges]")).toHaveCount(0);
  });

  test("winter snow persists settled hero drift and falling flakes across pages", async ({
    page,
  }) => {
    await page.goto("/?season=winter");
    const canvas = page.locator("[data-seasonal-canvas]");
    await expect(canvas).toHaveAttribute("data-seasonal-active", "true");
    // Wait a couple animation frames so hero mounds seed and draw.
    await page.waitForTimeout(200);

    // Navigating away triggers pagehide and saves the snapshot to sessionStorage.
    await page.goto("/search?season=winter");
    await expect(canvas).toHaveAttribute("data-seasonal-active", "true");

    const savedRaw = await page.evaluate(() =>
      sessionStorage.getItem("madgrades-snow"),
    );
    expect(savedRaw).not.toBeNull();
    const saved = JSON.parse(savedRaw ?? "{}") as {
      hero: unknown[] | null;
      falling: unknown[];
    };
    expect(Array.isArray(saved.hero)).toBe(true);
    expect((saved.hero ?? []).length).toBeGreaterThan(20);
    expect(saved.falling.length).toBeGreaterThan(0);
    expect((saved.hero ?? []).length + saved.falling.length).toBeLessThanOrEqual(
      150,
    );
  });

  test.describe("prefers-reduced-motion: reduce", () => {
    test.use({ reducedMotion: "reduce" });

    test("suppresses seasonal animation and hides toggle", async ({ page }) => {
      await page.goto("/?season=winter");
      const canvas = page.locator("[data-seasonal-canvas]");
      await expect(canvas).toBeHidden();
      await expect(canvas).toHaveAttribute("data-seasonal-active", "false");
      await expect(page.locator("[data-seasonal-toggle]")).toBeHidden();
      await expect(page.locator("[data-snow-ledges]")).toHaveCount(0);
    });
  });
});
