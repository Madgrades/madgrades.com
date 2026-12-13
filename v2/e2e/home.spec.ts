import { expect, test } from "@playwright/test";

/** Whether the site pins the hero's random picks (scripts/e2e.ts). */
const hermetic = process.env.E2E_HERMETIC === "true";

test.describe("home", { tag: "@journey:home" }, () => {
  for (const [name, width, height] of [
    ["375x812", 375, 812],
    ["390x844", 390, 844],
    ["1366x768", 1366, 768],
  ] as const) {
    test(`above-the-fold hero fits cleanly on ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");

      // The chips are picked at random off a hermetic run, so take the 3
      // the page shows.
      const tryChips = page.locator(".search-box-try-chip");
      await expect(tryChips).toHaveCount(3);
      for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.getByRole("combobox"),
        tryChips.nth(0),
        tryChips.nth(1),
        tryChips.nth(2),
      ]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
          height,
        );
        expect((box?.x ?? 0) + (box?.width ?? Infinity)).toBeLessThanOrEqual(
          width,
        );
      }

      // All 3 Try chips sit on one row without wrapping or clipping.
      const chipBoxes = await Promise.all([
        tryChips.nth(0).boundingBox(),
        tryChips.nth(1).boundingBox(),
        tryChips.nth(2).boundingBox(),
      ]);
      for (const chipBox of chipBoxes) {
        expect(chipBox).not.toBeNull();
        expect(
          Math.abs((chipBox?.y ?? 0) - (chipBoxes[0]?.y ?? 0)),
        ).toBeLessThan(4);
      }

      if (width < 768) {
        const cue = page.getByRole("link", { name: "More below" });
        await expect(cue).toBeVisible();
        const cueBox = await cue.boundingBox();
        expect(cueBox).not.toBeNull();
        expect(
          (cueBox?.y ?? 0) + (cueBox?.height ?? Infinity),
        ).toBeLessThanOrEqual(height);

        const offeredBox = await page
          .locator(".offered-next-term")
          .boundingBox();
        expect(offeredBox).not.toBeNull();
        expect(offeredBox?.y ?? 0).toBeGreaterThanOrEqual(height - 1);

        const subjectsBox = await page
          .locator(".popular-subjects")
          .boundingBox();
        expect(subjectsBox).not.toBeNull();
        expect(subjectsBox?.y ?? 0).toBeGreaterThanOrEqual(height - 1);
      } else {
        await expect(page.locator(".scroll-cue")).toBeHidden();
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(overflow).toBeLessThanOrEqual(width);
    });
  }

  test("the beta banner leaves the mobile scroll cue above the fold", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      // The beta's one-time welcome would cover the page.
      localStorage.setItem("madgrades.betaWelcome.v1", "shown");
    });
    for (const [width, height] of [
      [375, 812],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/?beta=1");
      await expect(page.locator("[data-beta-banner]")).toBeVisible();
      const cue = page.getByRole("link", { name: "More below" });
      await expect(cue).toBeVisible();
      const box = await cue.boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        height,
      );
    }
  });

  test("the rollout bar leaves the mobile scroll cue above the fold", async ({
    page,
    baseURL,
  }) => {
    test.skip(
      !["localhost", "127.0.0.1"].includes(
        new URL(baseURL ?? "http://localhost").hostname,
      ),
      "?rollout=1 shows the bar only on a local site (offersClassic)",
    );
    for (const [width, height] of [
      [375, 812],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/?rollout=1");
      await expect(page.locator("[data-rollout-banner]")).toBeVisible();
      const cue = page.getByRole("link", { name: "More below" });
      await expect(cue).toBeVisible();
      const box = await cue.boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        height,
      );
    }
  });

  test("hero specimen starts deterministically on Mathematics and mixes entity types", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "specimen card is desktop-only");
    await page.goto("/");
    const specimen = page.locator(".home-hero .specimen");
    await expect(specimen).toBeVisible();
    const raw = await specimen.getAttribute("data-specimens");
    expect(raw).not.toBeNull();
    const frames = JSON.parse(raw ?? "[]") as { href: string; name: string }[];
    // It starts on the first specimen, Mathematics in a hermetic run and
    // picked at random elsewhere.
    await expect(specimen.locator(".caption-name")).toHaveText(
      hermetic ? "Mathematics" : (frames[0]?.name ?? ""),
    );
    expect(frames.some((f) => f.href.startsWith("/subjects/"))).toBe(true);
    expect(frames.some((f) => f.href.startsWith("/courses/"))).toBe(true);
    expect(frames.some((f) => f.href.startsWith("/terms/"))).toBe(true);
  });

  test("popular subjects show grade sparklines without GPA numbers", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator(".popular-subjects");
    await expect(
      section.getByRole("heading", { name: "Browse by subject" }),
    ).toBeVisible();
    const cards = section.locator(".row");
    await expect(cards.first()).toBeVisible();
    await expect(cards.first().locator(".grade-spark")).toBeVisible();
    await expect(section).not.toContainText(/\b[0-4]\.\d\d\b/);
  });

  test("tapping a Try chip fills the live search box in place", async ({
    page,
  }) => {
    await page.goto("/");
    // The second chip is always a search (Mathematics in a hermetic run);
    // the third may link to a term.
    const chip = page.locator(".search-box-try-chip").nth(1);
    const label = (await chip.textContent())?.trim() ?? "";
    expect(label).not.toBe("");
    await chip.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("combobox")).toHaveValue(label);
    await expect(page.locator(".search-box-results")).toBeVisible();
  });

  test("tapping the semester Try chip opens that term page", async ({
    page,
  }) => {
    await page.goto("/");
    const chip = page.locator(".search-box-try-chip", { hasText: "Fall 2026" });
    await expect(chip).toHaveAttribute("href", "/terms/fall-2026");
  });

  test("mobile scroll cue scrolls to the next section and fades out", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const cue = page.getByRole("link", { name: "More below" });
    await expect(cue).toBeVisible();
    await cue.click();
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(200);
    await expect(page.locator(".scroll-cue")).toHaveClass(/is-hidden/);
  });

  test("hero search dropdown stays anchored to the input and inside a 1024px viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/");
    const input = page.getByRole("combobox");
    await input.click();
    await expect(page.locator(".search-box-results")).toBeHidden();
    await input.fill("math");
    const results = page.locator(".search-box-results");
    await expect(results).toBeVisible();
    const inputBox = await input.boundingBox();
    const resultsBox = await results.boundingBox();
    expect(inputBox).not.toBeNull();
    expect(resultsBox).not.toBeNull();
    expect(resultsBox?.x ?? -1).toBeGreaterThanOrEqual((inputBox?.x ?? 0) - 1);
    expect(
      (resultsBox?.x ?? 0) + (resultsBox?.width ?? Infinity),
    ).toBeLessThanOrEqual(1024);
  });

  test("offered in next term lists subjects linking into search filtered to that term", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator(".offered-next-term");
    await expect(
      section.getByRole("heading", { name: /^Offered in / }),
    ).toBeVisible();
    const firstChip = section.locator(".chip-link").first();
    await expect(firstChip).toBeVisible();
    await expect(firstChip).toHaveAttribute(
      "href",
      /\/search\?subjects=\d+&term=\d+/,
    );
    await expect(section).not.toContainText(/\b[0-4]\.\d\d\b/);
  });
  test("student projects render cleanly without category filter pills", async ({
    page,
  }) => {
    await page.goto("/");
    const projects = page.locator(".student-projects");
    await expect(projects.locator(".sp-pill")).toHaveCount(0);
    await expect(
      projects.getByRole("link", { name: /MadEnroll/ }),
    ).toBeVisible();
    await expect(
      projects.getByRole("link", { name: /MadHousing/ }),
    ).toBeVisible();
  });

  test("focused mobile hero search keeps Try row aligned with horizontal gutter", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    await page.goto("/");
    const input = page.getByRole("combobox");
    await expect(input).not.toHaveAttribute("autofocus", "");
    await expect(input).not.toBeFocused();
    await input.click();
    await expect(page.locator(".search-box-hero.is-focused")).toBeVisible();
    const tryRow = page.locator(".search-box-hero.is-focused .search-box-try");
    await expect(tryRow).toBeVisible();
    const labelBox = await tryRow
      .locator(".search-box-try-label")
      .boundingBox();
    expect(labelBox).not.toBeNull();
    expect(labelBox?.x ?? 0).toBeGreaterThanOrEqual(12);
  });

  test("tapping the mobile header search icon focuses the search input synchronously", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    await page.goto("/courses/gxsj/introduction-to-algorithms");
    await page.locator("[data-open-search]").click();
    const dialog = page.locator("dialog[data-search-view][open]");
    await expect(dialog).toBeVisible();
    const isActive = await page.evaluate(() => {
      const input = document.querySelector(
        'dialog[data-search-view][open] input[name="query"]',
      );
      return input !== null && document.activeElement === input;
    });
    expect(isActive).toBe(true);
  });
});
