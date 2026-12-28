import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// The search suggestions by keyboard and with assistive technology, as the
// WAI-ARIA APG combobox (list autocomplete) describes: focus stays in the
// box, the arrows move a highlight, Escape closes then clears, and Tab
// moves on without choosing (closing the list).

const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The header's search box, opened from its icon on a phone. */
async function headerBox(page: Page, phone: boolean): Promise<Locator> {
  if (phone) {
    await page.getByRole("link", { name: "Search courses" }).click();
    await expect(
      page.getByRole("dialog", { name: "Search courses" }),
    ).toBeVisible();
  }
  const box = page
    .locator("header")
    .getByRole("combobox", { name: "Search courses" });
  // The island hydrates when the page is idle.
  await expect(box).toHaveAttribute("aria-controls", /.+/);
  await page.waitForFunction(() =>
    document.querySelector("header astro-island:not([ssr])"),
  );
  return box;
}

async function typeInto(box: Locator, text: string): Promise<void> {
  await box.click();
  await box.pressSequentially(text, { delay: 20 });
  await expect(box).toHaveAttribute("aria-expanded", "true");
  await expect(
    box.page().locator('[role="listbox"] [role="option"]').first(),
  ).toBeVisible();
}

/** What has focus, for messages: tag, class and name. */
function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (el === null || el === document.body) {
      return "body";
    }
    return `${el.tagName.toLowerCase()}.${el.className} ${el.getAttribute("aria-label") ?? ""}`;
  });
}

async function selectedOptions(page: Page): Promise<string[]> {
  return page
    .locator('[role="option"][aria-selected="true"]')
    .evaluateAll((all) => all.map((el) => el.id));
}

test.describe(
  "search suggestions by keyboard",
  { tag: "@journey:search" },
  () => {
    test.beforeEach(async ({ page }) => {
      // The beta's one-time welcome would cover the page.
      await page.addInitScript(() => {
        localStorage.setItem("madgrades.betaWelcome.v1", "shown");
      });
    });

    test("open suggestions pass axe", async ({ page }, info) => {
      const phone = info.project.name === "phone";
      await page.goto("/subjects");
      const box = await headerBox(page, phone);
      await typeInto(box, "comp");
      await box.press("ArrowDown");
      const open = await new AxeBuilder({ page })
        .include("header form")
        .withTags(wcag)
        .analyze();
      expect(open.violations).toEqual([]);

      await box.fill("zzzqqq");
      await expect(page.locator(".site-header [role=status]")).toHaveText(
        "No courses found",
      );
      await expect(box).toHaveAttribute("aria-expanded", "false");
      const empty = await new AxeBuilder({ page })
        .include("header form")
        .withTags(wcag)
        .analyze();
      expect(empty.violations).toEqual([]);
    });

    test("the hero's suggestions pass axe", async ({ page }) => {
      await page.goto("/");
      const box = page.locator(".home-hero").getByRole("combobox");
      await typeInto(box, "algorithms");
      const results = await new AxeBuilder({ page })
        .include(".home-hero form")
        .withTags(wcag)
        .analyze();
      expect(results.violations).toEqual([]);
    });

    test("the arrows move one highlight through the drawn options while focus stays in the box", async ({
      page,
    }, info) => {
      const phone = info.project.name === "phone";
      await page.goto("/subjects");
      const box = await headerBox(page, phone);
      await typeInto(box, "renault");
      const options = page.locator('[role="listbox"] [role="option"]');
      const ids = await options.evaluateAll((all) => all.map((el) => el.id));
      for (const id of ids) {
        await box.press("ArrowDown");
        await expect(box).toHaveAttribute("aria-activedescendant", id);
        expect(await selectedOptions(page)).toEqual([id]);
        await expect(box).toBeFocused();
      }
      // Past the last, back to the text; Up from there to the last.
      await box.press("ArrowDown");
      await expect(box).not.toHaveAttribute("aria-activedescendant");
      await box.press("ArrowUp");
      await expect(box).toHaveAttribute(
        "aria-activedescendant",
        ids.at(-1) ?? "",
      );

      // Enter opens the highlighted option.
      const href = await page
        .locator(`[id="${ids.at(-1) ?? ""}"]`)
        .getAttribute("href");
      await box.press("Enter");
      await expect(page).toHaveURL(href ?? "");
    });

    test("Enter with nothing highlighted searches for the words", async ({
      page,
    }, info) => {
      await page.goto("/subjects");
      const box = await headerBox(page, info.project.name === "phone");
      await typeInto(box, "introduction");
      await box.press("Enter");
      await expect(page).toHaveURL(/\/search\?query=introduction/);
    });

    test("Escape closes the list, then clears the text, keeping focus in the box", async ({
      page,
    }, info) => {
      await page.goto("/subjects");
      const box = await headerBox(page, info.project.name === "phone");
      await typeInto(box, "algorithms");
      await box.press("ArrowDown");
      await box.press("Escape");
      await expect(box).toHaveAttribute("aria-expanded", "false");
      await expect(box).not.toHaveAttribute("aria-activedescendant");
      await expect(page.locator("header .search-box-results")).toBeHidden();
      await expect(box).toHaveValue("algorithms");
      await expect(box).toBeFocused();
      await box.press("Escape");
      await expect(box).toHaveValue("");
      await expect(box).toBeFocused();
      // Down brings suggestions back once there are words again.
      await box.pressSequentially("algorithms");
      await box.press("Escape");
      await box.press("ArrowDown");
      await expect(box).toHaveAttribute("aria-expanded", "true");
    });

    test("Home and End move in the text, not the list", async ({
      page,
    }, info) => {
      await page.goto("/subjects");
      const box = await headerBox(page, info.project.name === "phone");
      await typeInto(box, "algorithms");
      await box.press("ArrowDown");
      const active = await box.getAttribute("aria-activedescendant");
      await box.press("Home");
      expect(
        await box.evaluate((el: HTMLInputElement) => el.selectionStart),
      ).toBe(0);
      await box.press("End");
      expect(
        await box.evaluate((el: HTMLInputElement) => el.selectionStart),
      ).toBe("algorithms".length);
      await expect(box).toHaveAttribute("aria-activedescendant", active ?? "");
    });

    test("Tab moves on through the box's buttons and out, closing the list", async ({
      page,
    }, info) => {
      test.skip(info.project.name === "phone", "the phone's sheet is below");
      await page.goto("/subjects");
      const box = await headerBox(page, false);
      await typeInto(box, "algorithms");
      await box.press("ArrowDown");
      await page.keyboard.press("Tab");
      expect(await focused(page)).toContain("Clear search");
      await expect(box).toHaveAttribute("aria-expanded", "false");
      await expect(page.locator("header .search-box-results")).toBeHidden();
      await page.keyboard.press("Tab");
      expect(await focused(page)).toContain("search-box-submit");
      await page.keyboard.press("Tab");
      // Out of the box, onto the next control in the header, never a hidden
      // option.
      const next = await page.evaluate(() => {
        const el = document.activeElement;
        return {
          inForm: el?.closest("form.search-box") !== null,
          option: el?.getAttribute("role") === "option",
          visible:
            el instanceof HTMLElement &&
            el.getBoundingClientRect().width > 0 &&
            getComputedStyle(el).visibility !== "hidden",
        };
      });
      expect(next).toEqual({ inForm: false, option: false, visible: true });
      // And back: Shift+Tab returns through the buttons to the box.
      await page.keyboard.press("Shift+Tab");
      expect(await focused(page)).toContain("search-box-submit");
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(box).toBeFocused();
    });

    test("Shift+Tab out of the box closes the list", async ({ page }, info) => {
      test.skip(info.project.name === "phone", "the phone's sheet is below");
      await page.goto("/subjects");
      const box = await headerBox(page, false);
      await typeInto(box, "algorithms");
      await page.keyboard.press("Shift+Tab");
      await expect(box).not.toBeFocused();
      expect(await focused(page)).not.toBe("body");
      await expect(box).toHaveAttribute("aria-expanded", "false");
      await expect(page.locator("header .search-box-results")).toBeHidden();
    });

    test("the mouse and the keyboard share one highlight", async ({
      page,
    }, info) => {
      test.skip(info.project.name === "phone", "no hover on a phone");
      await page.goto("/subjects");
      const box = await headerBox(page, false);
      await typeInto(box, "introduction");
      const options = page.locator('[role="listbox"] [role="option"]');
      await options.nth(2).hover();
      expect(await selectedOptions(page)).toEqual([
        await options.nth(2).getAttribute("id"),
      ]);
      await box.press("ArrowDown");
      expect(await selectedOptions(page)).toEqual([
        await options.nth(3).getAttribute("id"),
      ]);
      await expect(box).toBeFocused();
    });

    for (const look of [
      { theme: "light", contrast: "no-preference" },
      { theme: "dark", contrast: "no-preference" },
      { theme: "light", contrast: "more" },
      { theme: "dark", contrast: "more" },
    ] as const) {
      test(`the keyboard highlight is a 3:1 ring in ${look.theme}, contrast ${look.contrast}`, async ({
        page,
      }, info) => {
        await page.addInitScript((value) => {
          localStorage.setItem("madgrades-theme", value.theme);
          localStorage.setItem("madgrades-contrast", value.contrast);
        }, look);
        await page.goto("/subjects");
        const box = await headerBox(page, info.project.name === "phone");
        await typeInto(box, "introduction");
        await box.press("ArrowDown");
        await box.press("ArrowDown");
        const ratio = await page.evaluate(() => {
          const option = document.querySelector(
            '[role="option"][aria-selected="true"]',
          );
          if (option === null) {
            return 0;
          }
          const rgb = (color: string) =>
            (/rgba?\(([^)]+)\)/.exec(color)?.[1] ?? "0,0,0")
              .split(",")
              .slice(0, 3)
              .map(Number);
          const luminance = (c: number[]) => {
            const [r = 0, g = 0, b = 0] = c.map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const style = getComputedStyle(option);
          if (
            style.outlineStyle === "none" ||
            parseFloat(style.outlineWidth) < 2
          ) {
            return 0;
          }
          // The ring sits on the list's background.
          let el: Element | null = option.parentElement;
          let background = "rgba(0, 0, 0, 0)";
          while (el !== null) {
            const bg = getComputedStyle(el).backgroundColor;
            if (!bg.endsWith(", 0)") && bg !== "transparent") {
              background = bg;
              break;
            }
            el = el.parentElement;
          }
          const a = luminance(rgb(style.outlineColor));
          const b = luminance(rgb(background));
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
        expect(ratio).toBeGreaterThanOrEqual(3);
      });
    }

    test("forced colors keep a visible highlight", async ({ page }, info) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.goto("/subjects");
      const box = await headerBox(page, info.project.name === "phone");
      await typeInto(box, "introduction");
      await box.press("ArrowDown");
      const outline = await page
        .locator('[role="option"][aria-selected="true"]')
        .evaluate((el) => {
          const style = getComputedStyle(el);
          return { style: style.outlineStyle, width: style.outlineWidth };
        });
      expect(outline.style).not.toBe("none");
      expect(parseFloat(outline.width)).toBeGreaterThanOrEqual(2);
    });

    test("reduced motion stills the list's fade", async ({ page }, info) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/subjects");
      const box = await headerBox(page, info.project.name === "phone");
      await typeInto(box, "introduction");
      const durations = await page
        .locator("header .search-box-list")
        .evaluate((el) => getComputedStyle(el).animationDuration);
      expect(durations).toBe("0s");
    });

    test("the result count is announced once, politely", async ({
      page,
    }, info) => {
      await page.goto("/subjects");
      const box = await headerBox(page, info.project.name === "phone");
      const status = page.locator(".site-header [role=status]");
      await expect(status).toHaveAttribute("aria-live", "polite");
      await typeInto(box, "introduction");
      const count = await page
        .locator('[role="listbox"] [role="option"]')
        .count();
      await expect(status).toHaveText(`${String(count)} suggestions available`);
    });

    test("an input method's half-typed text is not searched", async ({
      page,
      browserName,
    }, info) => {
      test.skip(browserName !== "chromium", "drives the IME through CDP");
      await page.goto("/subjects");
      const box = await headerBox(page, info.project.name === "phone");
      await box.click();
      const queries: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes("/suggest")) {
          queries.push(new URL(request.url()).searchParams.get("query") ?? "");
        }
      });
      const cdp = await page.context().newCDPSession(page);
      for (const text of ["j", "ji", "jis", "jisuan"]) {
        await cdp.send("Input.imeSetComposition", {
          text,
          selectionStart: text.length,
          selectionEnd: text.length,
        });
      }
      // Longer than the suggestions' debounce.
      await page.waitForTimeout(400);
      expect(queries).toEqual([]);
      await expect(box).toHaveAttribute("aria-expanded", "false");
      await cdp.send("Input.insertText", { text: "计算" });
      await expect.poll(() => queries).toEqual(["计算"]);
    });

    for (const lang of ["es", "zh-CN"] as const) {
      test(`in ${lang} the page says its language and the course names say English`, async ({
        page,
        context,
        baseURL,
      }, info) => {
        await context.addCookies([
          { name: "lang", value: lang, url: baseURL ?? "" },
        ]);
        await page.goto("/subjects");
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        const box = page.locator("header").getByRole("combobox");
        if (info.project.name === "phone") {
          await page.locator("[data-open-search]").click();
        }
        await expect(box).toHaveAttribute("aria-controls", /.+/);
        await typeInto(box, "algorithms");
        const options = page.locator('[role="listbox"] [role="option"]');
        const langs = await options.evaluateAll((all) =>
          all.map(
            (el) =>
              el.getAttribute("lang") ??
              el.querySelector("[lang]")?.getAttribute("lang"),
          ),
        );
        expect(new Set(langs)).toEqual(new Set(["en"]));
      });
    }
  },
);

test.describe(
  "search suggestions on a phone",
  { tag: "@journey:search" },
  () => {
    test.beforeEach(async ({ page }, info) => {
      test.skip(info.project.name !== "phone", "phone layout only");
      await page.addInitScript(() => {
        localStorage.setItem("madgrades.betaWelcome.v1", "shown");
      });
    });

    test("options are whole-row targets", async ({ page }) => {
      await page.goto("/subjects");
      const box = await headerBox(page, true);
      await typeInto(box, "comp");
      const small = await page
        .locator(
          '[role="listbox"] [role="option"], header .search-box-clear, header .search-box-submit, header .search-close',
        )
        .evaluateAll((all) =>
          all
            .map((el) => {
              const rect = el.getBoundingClientRect();
              return {
                id: el.id || (el.getAttribute("class") ?? ""),
                w: rect.width,
                h: rect.height,
              };
            })
            .filter((r) => r.w < 24 || r.h < 24),
        );
      expect(small).toEqual([]);
      const rows = await page
        .locator('[role="listbox"] .search-box-option')
        .evaluateAll((all) =>
          all.map((el) => el.getBoundingClientRect().height),
        );
      expect(Math.min(...rows)).toBeGreaterThanOrEqual(44);
    });

    test("the search sheet keeps focus inside and gives it back on close", async ({
      page,
    }) => {
      await page.goto("/subjects");
      const trigger = page.locator("[data-open-search]");
      await trigger.focus();
      await page.keyboard.press("Enter");
      const sheet = page.getByRole("dialog", { name: "Search courses" });
      await expect(sheet).toBeVisible();
      const box = sheet.getByRole("combobox");
      await expect(box).toBeFocused();
      await typeInto(box, "algorithms");

      // Tab closes the list; focus order follows the drawing: the box, its
      // buttons, Back, and around again.
      await page.keyboard.press("Tab");
      await expect(box).toHaveAttribute("aria-expanded", "false");
      await page.keyboard.press("Shift+Tab");
      await expect(box).toBeFocused();
      const order: string[] = [];
      for (let i = 0; i < 8; i += 1) {
        await page.keyboard.press("Tab");
        order.push(
          await page.evaluate(() => {
            const el = document.activeElement;
            const inSheet = el?.closest("dialog[open]") !== null;
            return inSheet
              ? (el?.getAttribute("aria-label") ??
                  el?.getAttribute("role") ??
                  "")
              : `outside: ${el.tagName}`;
          }),
        );
      }
      expect(order.filter((name) => name.startsWith("outside"))).toEqual([]);
      expect(order.slice(0, 3)).toEqual([
        "Clear search",
        "Search",
        "Close search",
      ]);

      await box.focus();
      await page.keyboard.press("Shift+Tab");
      expect(await focused(page)).toContain("Close search");

      // Escape closes the list, then clears, then closes the sheet.
      await box.focus();
      await box.press("ArrowDown");
      await expect(box).toHaveAttribute("aria-expanded", "true");
      await box.press("Escape");
      await expect(sheet).toBeVisible();
      await box.press("Escape");
      await expect(box).toHaveValue("");
      await expect(sheet).toBeVisible();
      await box.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(trigger).toBeFocused();

      // The sheet's Back button gives focus back too.
      await page.keyboard.press("Enter");
      await expect(sheet).toBeVisible();
      await sheet.getByRole("button", { name: "Close search" }).press("Enter");
      await expect(sheet).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("the home search's full-screen mode keeps focus inside and Back returns it to the box", async ({
      page,
    }) => {
      await page.goto("/");
      const box = page.locator(".home-hero").getByRole("combobox");
      await expect(box).toHaveAttribute("aria-controls", /.+/);
      await box.click();
      await expect(page.locator(".search-box-hero.is-focused")).toBeVisible();
      await box.pressSequentially("algorithms", { delay: 20 });
      await expect(box).toHaveAttribute("aria-expanded", "true");
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press("Tab");
        const inside = await page.evaluate(
          () =>
            document.activeElement?.closest(".search-box-hero.is-focused") !==
            null,
        );
        expect(inside, await focused(page)).toBe(true);
      }
      const back = page.getByRole("button", { name: "Back" });
      await back.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator(".search-box-hero.is-focused")).toHaveCount(0);
      await expect(box).toBeFocused();
      await expect(box).toHaveAttribute("aria-expanded", "false");
    });
  },
);
