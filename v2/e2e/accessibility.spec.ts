import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const pages = [
  "/",
  "/search?query=calculus",
  "/courses/gxsj",
  "/courses/gxsj?compareWith=gmup",
  "/subjects/266/computer-sciences",
  "/instructors/vzghw",
  "/explore/course",
  "/about",
  "/whats-new",
] as const;

// Every page axe checks: one of each kind a visitor can reach.
const axePages = [
  ...pages,
  "/courses/gxsj?instructorId=0006043085",
  "/courses/PSYCH-202",
  "/subjects",
  "/instructors",
  "/terms",
  "/terms/fall-2025",
  "/shortlist?courses=gxsj,gmup,kxsx",
  "/ai",
  "/labs",
] as const;
const axeTags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

async function setTheme(page: Page, theme: "light" | "dark"): Promise<void> {
  await page.addInitScript((value: "light" | "dark") => {
    localStorage.setItem("madgrades-theme", value);
  }, theme);
}

async function setContrast(
  page: Page,
  contrast: "more" | "no-preference",
): Promise<void> {
  await page.addInitScript((value: "more" | "no-preference") => {
    localStorage.setItem("madgrades-contrast", value);
  }, contrast);
}

interface ContrastFailure {
  selector: string;
  text: string;
  ratio: number;
}

async function checkContrast(
  page: Page,
  selectors: readonly string[],
  minRatio = 4.5,
): Promise<ContrastFailure[]> {
  return page.evaluate(
    ({ sels, threshold }) => {
      function parseRgb(
        color: string,
      ): [number, number, number, number] | null {
        const m =
          /rgba?\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\s*\)/.exec(
            color,
          );
        if (m === null) {
          return null;
        }
        return [
          Number(m[1]),
          Number(m[2]),
          Number(m[3]),
          m[4] === undefined ? 1 : Number(m[4]),
        ];
      }

      function blend(
        fg: [number, number, number, number],
        bg: [number, number, number],
      ): [number, number, number] {
        const a = fg[3];
        return [
          fg[0] * a + bg[0] * (1 - a),
          fg[1] * a + bg[1] * (1 - a),
          fg[2] * a + bg[2] * (1 - a),
        ];
      }

      function effectiveBg(el: Element): [number, number, number] {
        const chain: [number, number, number, number][] = [];
        let cur: Element | null = el;
        while (cur !== null) {
          const bg = parseRgb(getComputedStyle(cur).backgroundColor);
          if (bg !== null && bg[3] > 0) {
            chain.push(bg);
            if (bg[3] >= 0.999) {
              break;
            }
          }
          cur = cur.parentElement;
        }
        let out: [number, number, number] = [255, 255, 255];
        for (let i = chain.length - 1; i >= 0; i--) {
          const layer = chain[i];
          if (layer !== undefined) {
            out = blend(layer, out);
          }
        }
        return out;
      }

      function luminance([r, g, b]: [number, number, number]): number {
        const toLinear = (v: number): number => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return (
          0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
        );
      }

      const failures: { selector: string; text: string; ratio: number }[] = [];
      for (const selector of sels) {
        for (const el of document.querySelectorAll(selector)) {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) {
            continue;
          }
          const style = getComputedStyle(el);
          if (style.visibility === "hidden" || style.display === "none") {
            continue;
          }
          const fgRaw = parseRgb(style.color);
          if (fgRaw === null) {
            continue;
          }
          const opacity = Number(style.opacity);
          const bg = effectiveBg(el);
          const fg = blend(
            [fgRaw[0], fgRaw[1], fgRaw[2], fgRaw[3] * opacity],
            bg,
          );
          const l1 = luminance(fg);
          const l2 = luminance(bg);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          if (ratio < threshold) {
            failures.push({
              selector,
              text: el.textContent.trim().slice(0, 40),
              ratio: Number(ratio.toFixed(2)),
            });
          }
        }
      }
      return failures;
    },
    { sels: selectors, threshold: minRatio },
  );
}

test.describe("WCAG 2.2 AA accessibility", { tag: "@journey:a11y" }, () => {
  for (const path of pages) {
    test(`${path} has skip link, single h1, valid ARIA, and unique nav labels`, async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      // Skip link is first child link to #content and main#content exists.
      const skip = page.locator("a.skip-link");
      await expect(skip).toHaveAttribute("href", "#content");
      await expect(page.locator("main#content")).toHaveCount(1);

      // Exactly one h1 per page.
      await expect(page.locator("h1")).toHaveCount(1);

      // No anchor links use invalid aria-pressed.
      await expect(page.locator("a[aria-pressed]")).toHaveCount(0);

      // No duplicate <nav> landmarks share an identical aria-label.
      const duplicateNavLabels = await page.evaluate(() => {
        const labels = [...document.querySelectorAll("nav[aria-label]")].map(
          (el) => el.getAttribute("aria-label"),
        );
        return labels.filter((l, i) => l !== null && labels.indexOf(l) !== i);
      });
      expect(duplicateNavLabels).toEqual([]);
    });
  }

  for (const theme of ["light", "dark"] as const) {
    for (const path of axePages) {
      test(`${path} passes axe in ${theme} mode`, async ({ page }) => {
        // Colors fade between states, and axe would read one mid-fade.
        await page.emulateMedia({ reducedMotion: "reduce" });
        await setTheme(page, theme);
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        const { violations } = await new AxeBuilder({ page })
          .withTags(axeTags)
          .analyze();
        expect(
          violations.map(({ id, nodes }) => ({
            id,
            targets: nodes.map((node) => node.target.join(" ")),
          })),
        ).toEqual([]);
      });
    }

    test(`key elements meet 4.5:1 contrast in ${theme} mode`, async ({
      page,
    }) => {
      await setTheme(page, theme);
      const checks: readonly {
        path: string;
        selectors: readonly string[];
      }[] = [
        {
          path: "/",
          selectors: [
            ".promo-card .host",
            ".course-code",
            ".site-footer .badge",
          ],
        },
        {
          path: "/courses/gxsj",
          selectors: [
            ".course-heading .gpa-facts-meta span",
            ".op-term",
            ".op-term.offered",
            ".shortlist-save",
          ],
        },
        {
          path: "/instructors/vzghw",
          selectors: [".season", ".search-link"],
        },
        {
          path: "/about",
          selectors: [".button-primary"],
        },
      ];

      for (const { path, selectors } of checks) {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        const failures = await checkContrast(page, selectors);
        expect(
          failures,
          `${theme} contrast failures on ${path}: ${JSON.stringify(failures)}`,
        ).toEqual([]);
      }
    });
  }

  test("interactive targets meet 24x24px minimum size", async ({ page }) => {
    const targetChecks: readonly {
      path: string;
      selectors: readonly string[];
    }[] = [
      {
        path: "/courses/gxsj",
        selectors: [
          ".ci-profile",
          "button.help-tip",
          ".source-line a",
          ".report-trigger",
          ".site-footer .badge",
          ".language-switcher.footer a.choice",
          "[data-contrast-toggle]",
        ],
      },
      {
        path: "/courses/gxsj?compareWith=gmup",
        selectors: [".summary-card .listing a"],
      },
      {
        path: "/instructors/vzghw",
        selectors: [".search-link"],
      },
      {
        path: "/subjects/266/computer-sciences",
        selectors: [".search-link"],
      },
    ];

    for (const { path, selectors } of targetChecks) {
      await page.goto(path);
      const small = await page.evaluate((sels) => {
        const bad: { selector: string; w: number; h: number }[] = [];
        for (const selector of sels) {
          for (const el of document.querySelectorAll(selector)) {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) {
              continue;
            }
            if (rect.width < 23.5 || rect.height < 23.5) {
              bad.push({
                selector,
                w: Number(rect.width.toFixed(1)),
                h: Number(rect.height.toFixed(1)),
              });
            }
          }
        }
        return bad;
      }, selectors);
      expect(
        small,
        `Undersized targets on ${path}: ${JSON.stringify(small)}`,
      ).toEqual([]);
    }
  });

  test("help-tip is a button dismissible with Escape and filter-sheet has aria-modal", async ({
    page,
  }) => {
    await page.goto("/courses/gxsj");
    const tip = page.locator("button.help-tip").first();
    await expect(tip).toHaveAttribute("aria-expanded", "false");
    await tip.click();
    await expect(tip).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(tip).toHaveAttribute("aria-expanded", "false");

    await page.goto("/search?query=calculus");
    await expect(page.locator("dialog[data-filter-sheet]")).toHaveAttribute(
      "aria-modal",
      "true",
    );
  });

  test("search combobox Escape closes suggestions while keeping input focused", async ({
    page,
  }) => {
    await page.goto("/search?query=calculus");
    const input = page.locator('.site-header input[role="combobox"]');
    await input.click();
    await input.fill("algo");
    await expect(input).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await expect(input).toBeFocused();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`high-contrast mode meets WCAG AAA 7:1 contrast in ${theme} mode`, async ({
      page,
    }) => {
      await setTheme(page, theme);
      await setContrast(page, "more");
      const checks: readonly {
        path: string;
        selectors: readonly string[];
      }[] = [
        {
          path: "/",
          selectors: [
            "h1",
            "p",
            ".promo-card .host",
            ".course-code",
            ".site-footer .badge",
            "[data-contrast-toggle]",
          ],
        },
        {
          path: "/courses/gxsj",
          selectors: [
            "h1",
            ".course-heading .gpa-facts-meta span",
            ".op-term",
            ".op-term.offered",
            ".shortlist-save",
            ".col-label strong",
            ".col-label small",
          ],
        },
        {
          path: "/instructors/vzghw",
          selectors: ["h1", ".season", ".search-link"],
        },
        {
          path: "/about",
          selectors: ["h1", "p", ".button-primary"],
        },
      ];

      for (const { path, selectors } of checks) {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute(
          "data-contrast",
          "more",
        );
        const failures = await checkContrast(page, selectors, 7.0);
        expect(
          failures,
          `${theme} high-contrast AAA failures on ${path}: ${JSON.stringify(failures)}`,
        ).toEqual([]);
      }
    });
  }

  test("high-contrast toggle persists and respects prefers-contrast: more", async ({
    page,
  }) => {
    await page.goto("/");
    const toggle = page.locator("[data-contrast-toggle]");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("html")).toHaveAttribute(
      "data-contrast",
      "no-preference",
    );

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    expect(
      await page.evaluate(() => localStorage.getItem("madgrades-contrast")),
    ).toBe("more");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    // Clear stored preference and emulate OS prefers-contrast: more.
    await page.evaluate(() => {
      localStorage.removeItem("madgrades-contrast");
    });
    await page.emulateMedia({ contrast: "more" });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    // Manual override turns high contrast off even under prefers-contrast: more.
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-contrast",
      "no-preference",
    );
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(
      await page.evaluate(() => localStorage.getItem("madgrades-contrast")),
    ).toBe("no-preference");
  });
});
