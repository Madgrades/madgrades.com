import { expect, test } from "@playwright/test";

interface LayoutShiftLike extends PerformanceEntry {
  readonly value: number;
  readonly hadRecentInput: boolean;
}

test.describe("beta preview bar", { tag: "@journey:beta-preview" }, () => {
  test("stays absent on normal non-beta loads", async ({ page }) => {
    const response = await page.goto("/courses/gxsj");
    expect(response?.status()).toBe(200);
    await expect(page.locator("[data-beta-banner]")).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });

  test("renders quiet beta bar with path parity and feedback link on ?beta=1", async ({
    page,
  }) => {
    const response = await page.goto("/courses/gxsj?beta=1");
    expect(response?.status()).toBe(200);

    const banner = page.locator("[data-beta-banner]");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("Beta");
    await expect(banner).toContainText("Previewing the new Madgrades");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );

    const classic = banner.locator("[data-beta-classic]");
    await expect(classic).toHaveAttribute(
      "href",
      "https://madgrades.com/courses/1f36cc02-0eee-3fcf-be09-1ad17aecf83c?variant=classic",
    );

    const feedback = banner.locator("[data-beta-feedback]");
    await expect(feedback).toHaveAttribute(
      "href",
      "mailto:hello@madgrades.com?subject=Madgrades%20Beta%20Feedback",
    );
  });

  test("fits on one line at phone widths", async ({ page }) => {
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/courses/gxsj?beta=1");
      const banner = page.locator("[data-beta-banner]");
      await expect(banner).toHaveJSProperty(
        "innerText",
        "BETA\nClassic\nFeedback",
      );
      const centers = await banner
        .locator(".beta-pill, .beta-link")
        .evaluateAll((items) =>
          items.map((item) => {
            const box = item.getBoundingClientRect();
            return Math.round(box.top + box.height / 2);
          }),
        );
      expect(new Set(centers).size).toBe(1);
      const box = await banner.boundingBox();
      expect(box?.height).toBeLessThan(48);
    }
  });

  test("falls back to classic home on v2-only routes", async ({ page }) => {
    for (const path of [
      "/terms?beta=1",
      "/subjects?beta=1",
      "/privacy?beta=1",
    ]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(
        page.locator("[data-beta-banner] [data-beta-classic]"),
      ).toHaveAttribute("href", "https://madgrades.com/?variant=classic");
    }
  });

  test("preserves search query params on the classic link", async ({
    page,
  }) => {
    const response = await page.goto("/search?query=calculus&beta=1");
    expect(response?.status()).toBe(200);

    await expect(
      page.locator("[data-beta-banner] [data-beta-classic]"),
    ).toHaveAttribute(
      "href",
      "https://madgrades.com/search?query=calculus&variant=classic",
    );
  });

  test("causes zero layout shift on cold load", async ({ page }) => {
    await page.addInitScript(() => {
      const store = window as unknown as { __betaCls: number };
      store.__betaCls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as LayoutShiftLike;
          if (!shift.hadRecentInput) {
            store.__betaCls += shift.value;
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    const response = await page.goto("/courses/gxsj?beta=1");
    expect(response?.status()).toBe(200);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);

    const cls = await page.evaluate(
      () => (window as unknown as { __betaCls?: number }).__betaCls ?? 0,
    );
    expect(cls).toBeLessThan(0.001);
  });
});

test.describe("rollout bar", { tag: "@journey:beta-preview" }, () => {
  test("offers classic on the same page for the new variant", async ({
    page,
  }) => {
    const response = await page.goto("/search?query=calc&rollout=1");
    expect(response?.status()).toBe(200);
    await expect(page.locator("[data-beta-banner]")).toHaveCount(0);
    const bar = page.locator("[data-rollout-banner]");
    await expect(bar).toBeVisible();
    await expect(bar.locator("[data-rollout-classic]")).toHaveAttribute(
      "href",
      "/search?query=calc&variant=classic",
    );
    await expect(bar).toContainText("You're trying the new Madgrades");
    await expect(bar.locator("[data-rollout-classic]")).toContainText(
      "Use classic Madgrades",
    );
    await expect(bar.locator("[data-rollout-classic]")).not.toHaveAttribute(
      "target",
      /.*/,
    );
    await expect(bar.locator("[data-beta-feedback]")).toBeVisible();
    // The footer keeps its own link back.
    await expect(page.locator("[data-classic-choice]")).toHaveAttribute(
      "href",
      "/search?query=calc&variant=classic",
    );
  });

  test("stays off without the rollout and on the beta", async ({ page }) => {
    await page.goto("/courses/gxsj");
    await expect(page.locator("[data-rollout-banner]")).toHaveCount(0);
    await page.goto("/courses/gxsj?beta=1&rollout=1");
    await expect(page.locator("[data-rollout-banner]")).toHaveCount(0);
    await expect(page.locator("[data-beta-banner]")).toBeVisible();
  });

  test("fits on one line at phone widths", async ({ page }) => {
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/courses/gxsj?rollout=1");
      const bar = page.locator("[data-rollout-banner]");
      await expect(bar).toHaveJSProperty("innerText", "NEW\nClassic\nFeedback");
      const centers = await bar
        .locator(".beta-pill, .beta-link")
        .evaluateAll((items) =>
          items.map((item) => {
            const box = item.getBoundingClientRect();
            return Math.round(box.top + box.height / 2);
          }),
        );
      expect(new Set(centers).size).toBe(1);
      const box = await bar.boundingBox();
      expect(box?.height).toBeLessThan(48);
    }
  });
});
