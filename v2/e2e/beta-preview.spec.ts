import { expect, test, type Page } from "@playwright/test";
import { betaWelcomeKey } from "../src/site/whats-new/whats-new-seen.ts";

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
      expect(box?.height).toBeLessThanOrEqual(32);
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
    await expect(page.locator("footer [data-classic-choice]")).toHaveAttribute(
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
      expect(box?.height).toBeLessThanOrEqual(32);
    }
  });
});

async function headerAndHeadingY(
  page: Page,
): Promise<{ header: number; heading: number }> {
  const header = await page.locator("header.site-header").boundingBox();
  const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
  return { header: header?.y ?? -1, heading: heading?.y ?? -1 };
}

test.describe("hiding the bar", { tag: "@journey:beta-preview" }, () => {
  const course = "/courses/ixjw/introduction-to-computer-engineering";
  for (const [kind, param, selector] of [
    ["beta", "beta=1", "[data-beta-banner]"],
    ["rollout", "rollout=1", "[data-rollout-banner]"],
  ] as const) {
    for (const [name, width, height] of [
      ["375x812", 375, 812],
      ["1366x768", 1366, 768],
    ] as const) {
      test(`the ${kind} bar's x hides it for good at ${name}`, async ({
        page,
      }) => {
        // The beta's one-time welcome would open over the bar; seen already.
        await page.addInitScript((key) => {
          localStorage.setItem(key, "shown");
        }, betaWelcomeKey);
        await page.setViewportSize({ width, height });
        await page.goto(course);
        const noBar = await headerAndHeadingY(page);

        await page.goto(`${course}?${param}`);
        const bar = page.locator(selector);
        await expect(bar).toBeVisible();
        const dismiss = bar.getByRole("button", { name: "Hide this bar" });
        const box = await dismiss.boundingBox();
        expect(box?.width).toBeGreaterThanOrEqual(44);
        await dismiss.focus();
        await page.keyboard.press("Enter");
        await expect(bar).toBeHidden();
        // Focus lands on the header, not back at the top of the page.
        await expect(page.locator("header.site-header")).toBeFocused();
        expect(await headerAndHeadingY(page)).toEqual(noBar);

        // Still hidden on the next page, from first paint, in the same place
        // as without a bar.
        await page.goto(`${course}?${param}`);
        await expect(bar).toBeHidden();
        expect(await headerAndHeadingY(page)).toEqual(noBar);

        // The way back to classic stays: in the footer, and in the menu on
        // phones.
        const footerLink = page.locator("footer [data-classic-choice]");
        await expect(footerLink).toHaveText(/Use classic Madgrades/);
        if (width < 768) {
          await page.locator("header summary.menu-button").click();
          await expect(
            page.locator("header [data-classic-choice]"),
          ).toBeVisible();
        }
      });
    }
  }

  test("a dismissal older than 30 days shows the bar again", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "madgrades-bar-hidden",
        String(Date.now() - 31 * 24 * 60 * 60 * 1000),
      );
    });
    await page.goto("/courses/gxsj?rollout=1");
    await expect(page.locator("[data-rollout-banner]")).toBeVisible();
  });
});
