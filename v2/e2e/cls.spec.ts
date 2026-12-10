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

const pages = [
  "/",
  "/search",
  "/search?query=calculus",
  "/courses/gxsj",
  "/courses/gxsj/introduction-to-algorithms?baseline=subject",
  "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
  "/subjects/266/computer-sciences",
  "/subjects/266/computer-sciences?baseline=5y",
  "/subjects/266/computer-sciences?levels=200&term=1272",
  "/subjects",
  "/instructors",
  "/instructors/kvme/jeff-henriques",
  "/shortlist?courses=gxsj,gmup,kxsx",
  "/shortlist?courses=qtum,bqbb,kxsx&view=cards",
  "/terms",
  "/terms/spring-2026",
  "/terms/fall-2026",
  "/about",
  "/ai",
  "/privacy",
] as const;

test.describe("layout stability (CLS)", { tag: "@journey:page-width" }, () => {
  for (const path of pages) {
    test(`${path} has CLS under 0.001 on cold load`, async ({ page }) => {
      await page.addInitScript(installClsObserver);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const { cls, unfiltered } = await measureCls(page);
      expect(cls).toBeLessThan(0.001);
      expect(unfiltered).toBeLessThan(0.001);
    });
  }

  test("cold load with delayed webfont still has CLS under 0.001", async ({
    page,
  }) => {
    await page.route("**/*.woff2", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      await route.continue();
    });
    await page.addInitScript(installClsObserver);
    const response = await page.goto("/courses/gxsj");
    expect(response?.status()).toBe(200);
    const { cls, unfiltered } = await measureCls(page);
    expect(cls).toBeLessThan(0.001);
    expect(unfiltered).toBeLessThan(0.001);
  });

  test("warm-cache navigation from / to /courses/gxsj has CLS under 0.001", async ({
    page,
  }) => {
    await page.addInitScript(installClsObserver);
    await page.goto("/");
    await measureCls(page);

    // Navigate via a real anchor click so warm-cache font and stylesheet reuse
    // matches an interactive page transition from the home page.
    await page.evaluate(() => {
      const link = document.createElement("a");
      link.href = "/courses/gxsj";
      link.textContent = "COMP SCI 577";
      link.id = "cls-test-nav-link";
      document.body.append(link);
    });
    await Promise.all([
      page.waitForURL("**/courses/gxsj**"),
      page.locator("#cls-test-nav-link").click(),
    ]);
    const { cls, unfiltered } = await measureCls(page);
    expect(cls).toBeLessThan(0.001);
    expect(unfiltered).toBeLessThan(0.001);
  });

  test("saved shortlist in localStorage causes no header CLS", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("madgrades.shortlist.v1", JSON.stringify(["gxsj"]));
    });
    await page.addInitScript(installClsObserver);
    const response = await page.goto("/courses/gxsj");
    expect(response?.status()).toBe(200);
    const { cls, unfiltered } = await measureCls(page);
    expect(cls).toBeLessThan(0.001);
    expect(unfiltered).toBeLessThan(0.001);
  });
});
