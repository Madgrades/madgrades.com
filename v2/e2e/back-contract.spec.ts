import { expect, test, type Locator, type Page } from "@playwright/test";

// The back contract (CLAUDE.md, UI rule 3): every popup has a row here
// saying where one Back lands. A popup opened on a page takes one history
// entry, so one Back closes it and leaves the page as it was, and the next
// Back goes to the page before. Rows marked `pending` don't keep the
// contract yet; the pull request named moves them onto the overlay shell
// (#809) and turns them on.

interface Row {
  readonly popup: string;
  readonly url: string;
  /** Phones only, where the popup is a sheet rather than inline. */
  readonly phoneOnly?: boolean;
  readonly open: (page: Page) => Promise<void>;
  readonly surface: (page: Page) => Locator;
  /** A menu, closed with Escape: its close button shows only on phones. */
  readonly menu?: boolean;
  readonly pending?: string;
  /** Opens with a combobox's list open, which the first Escape closes. */
  readonly listOpen?: boolean;
}

const rows: readonly Row[] = [
  {
    popup: "course filters sheet",
    url: "/courses/gxsj",
    phoneOnly: true,
    open: (page) =>
      page
        .locator("[data-opens-sheet='course-filters']:visible")
        .first()
        .click(),
    surface: (page) => page.locator("dialog#course-filters"),
    listOpen: true,
  },
  {
    popup: "search filters sheet",
    url: "/search?query=calculus",
    phoneOnly: true,
    open: (page) =>
      page
        .locator("[data-opens-sheet='search-filters']:visible")
        .first()
        .click(),
    surface: (page) => page.locator("dialog#search-filters"),
  },
  {
    popup: "compare filters sheet",
    url: "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
    phoneOnly: true,
    open: (page) =>
      page
        .locator("[data-opens-sheet='compare-filters']:visible")
        .first()
        .click(),
    surface: (page) => page.locator("dialog#compare-filters"),
  },
  {
    popup: "compare picker on a course",
    url: "/courses/gxsj",
    open: async (page) => {
      await expect(
        page.locator("dialog#compare-picker[data-ready]"),
      ).toBeAttached();
      await page.locator("[data-compare-picker]:visible").first().click();
    },
    surface: (page) => page.locator("dialog#compare-picker"),
  },
  {
    popup: "compare picker on a comparison",
    url: "/courses/gxsj/introduction-to-algorithms?compareWith=gmup",
    open: async (page) => {
      await expect(
        page.locator("dialog#compare-picker[data-ready]"),
      ).toBeAttached();
      await page.locator("[data-compare-picker]:visible").first().click();
    },
    surface: (page) => page.locator("dialog#compare-picker"),
  },
  {
    popup: "What's new peel",
    url: "/courses/gxsj",
    open: (page) => page.locator("a[data-page-corner]").click(),
    surface: (page) => page.locator("dialog[data-peel]"),
  },
  {
    popup: "share sheet",
    url: "/courses/gxsj",
    open: (page) =>
      page.locator("[data-share-trigger]:visible").first().click(),
    surface: (page) => page.locator("dialog#share-drawer"),
  },
  {
    popup: "leave-site dialog",
    url: "/",
    open: async (page) => {
      const link = page.locator("a[data-external]:visible").first();
      await link.scrollIntoViewIfNeeded();
      await link.click();
    },
    surface: (page) => page.locator("dialog#leave-site"),
  },
  {
    popup: "header search",
    url: "/courses/gxsj",
    phoneOnly: true,
    open: (page) => page.locator("[data-open-search]").first().click(),
    surface: (page) => page.locator("dialog[data-search-view]"),
    pending: "#809, header search",
  },
  {
    popup: "header menu",
    url: "/courses/gxsj",
    phoneOnly: true,
    open: (page) => page.locator("header summary.menu-button").click(),
    surface: (page) => page.locator("header .collapsible"),
    pending: "#809, header menu",
  },
  {
    popup: "timeframe menu",
    url: "/courses/gxsj",
    open: (page) =>
      page.locator("details[data-timeframe-popover] summary").first().click(),
    surface: (page) =>
      page.locator("details[data-timeframe-popover] .popover-panel").first(),
    menu: true,
  },
  {
    popup: "report a data issue menu",
    url: "/courses/gxsj",
    open: async (page) => {
      const summary = page.locator("details.report summary:visible").first();
      await summary.scrollIntoViewIfNeeded();
      await summary.click();
    },
    surface: (page) =>
      page.locator("details.report[open] .report-panel").first(),
    menu: true,
  },
];

test.describe("back contract", { tag: "@journey:back" }, () => {
  for (const row of rows) {
    test(`one Back closes the ${row.popup} and the next leaves the page`, async ({
      page,
    }, testInfo) => {
      test.skip(
        row.phoneOnly === true && testInfo.project.name !== "phone",
        "inline on wide screens",
      );
      test.fixme(row.pending !== undefined, row.pending);
      await page.goto("/about");
      await page.goto(row.url);
      const url = page.url();

      await row.open(page);
      await expect(row.surface(page)).toBeVisible();

      await page.goBack();
      await expect(row.surface(page)).toBeHidden();
      expect(page.url()).toBe(url);

      await page.goBack();
      await expect(page).toHaveURL(/\/about$/);
    });

    // The close button goes back too: a double tap must take only the
    // popup's entry, and leave none behind, so one Back leaves the page.
    test(`closing the ${row.popup} gives back its entry`, async ({
      page,
    }, testInfo) => {
      test.skip(
        row.phoneOnly === true && testInfo.project.name !== "phone",
        "inline on wide screens",
      );
      test.fixme(row.pending !== undefined, row.pending);
      await page.goto("/about");
      await page.goto(row.url);
      const url = page.url();

      await row.open(page);
      await expect(row.surface(page)).toBeVisible();

      if (row.menu === true) {
        await page.keyboard.press("Escape");
        await page.keyboard.press("Escape");
      } else {
        await row.surface(page).locator("[data-closes-sheet]").dblclick();
      }
      await expect(row.surface(page)).toBeHidden();
      expect(page.url()).toBe(url);

      await page.goBack();
      await expect(page).toHaveURL(/\/about$/);
    });

    // Escape closes the popup and gives back its entry, wherever focus is
    // inside it (a combobox keeps Escape only while its list is open).
    test(`Escape closes the ${row.popup} and gives back its entry`, async ({
      page,
    }, testInfo) => {
      test.skip(
        row.phoneOnly === true && testInfo.project.name !== "phone",
        "inline on wide screens",
      );
      test.fixme(row.pending !== undefined, row.pending);
      await page.goto("/about");
      await page.goto(row.url);
      const url = page.url();

      await row.open(page);
      await expect(row.surface(page)).toBeVisible();

      if (row.listOpen === true) {
        const list = row.surface(page).locator("[role=combobox]:focus");
        await expect(list).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press("Escape");
        await expect(list).toHaveAttribute("aria-expanded", "false");
        await expect(row.surface(page)).toBeVisible();
      }
      await page.keyboard.press("Escape");
      await expect(row.surface(page)).toBeHidden();
      expect(page.url()).toBe(url);

      await page.goBack();
      await expect(page).toHaveURL(/\/about$/);
    });
  }

  // A subject picker with typed text: Escape closes its list, then clears
  // the text, then closes the sheet and gives back its entry.
  test("Escape steps out of the search filters' subject picker", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "inline on wide screens");
    await page.goto("/about");
    await page.goto("/search?query=calculus");
    const url = page.url();
    await page
      .locator("[data-opens-sheet='search-filters']:visible")
      .first()
      .click();
    const sheet = page.locator("dialog#search-filters");
    await expect(sheet).toBeVisible();
    const box = sheet.getByRole("combobox", { name: /subjects/i });
    await box.click();
    await box.pressSequentially("comp");
    await expect(sheet.getByRole("option").first()).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(box).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Escape");
    await expect(box).toHaveValue("");
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    expect(page.url()).toBe(url);

    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
  });

  // Its Cancel button closes the dialog itself (<form method="dialog">),
  // which must give back the entry too.
  test("cancelling the leave-site dialog gives back its entry", async ({
    page,
  }) => {
    await page.goto("/about");
    await page.goto("/");
    const url = page.url();
    const link = page.locator("a[data-external]:visible").first();
    await link.scrollIntoViewIfNeeded();
    await link.click();
    const dialog = page.locator("dialog#leave-site");
    await expect(dialog).toBeVisible();

    await dialog.locator("button[value='cancel']").click();
    await expect(dialog).toBeHidden();
    expect(page.url()).toBe(url);

    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
  });

  // A choice made in a menu loads its page in place of the menu's entry.
  // A timeframe is saved and the same page comes back, so one Back goes to
  // the page before it, not to the menu or to the page a second time.
  test("a timeframe chosen in its menu takes the menu's entry", async ({
    page,
  }) => {
    await page.goto("/about");
    await page.goto("/courses/gxsj");
    const url = page.url();
    await page
      .locator("details[data-timeframe-popover] summary")
      .first()
      .click();
    const choice = page
      .locator(
        "details[data-timeframe-popover][open] a[data-timeframe-choice]:not([aria-current])",
      )
      .first();
    const preset = await choice.getAttribute("data-timeframe-choice");
    await choice.click();
    await expect(
      page
        .locator(
          `details[data-timeframe-popover] [data-timeframe-option="${preset ?? ""}"]`,
        )
        .first(),
    ).toHaveAttribute("aria-current", "true");
    expect(page.url()).toBe(url);

    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
  });

  // A menu's phone sheet closes from its close button or a tap on its
  // backdrop, each giving back the menu's one entry.
  for (const way of ["close button", "backdrop"] as const) {
    test(`the timeframe sheet's ${way} gives back its entry`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "phone", "a sheet on phones only");
      await page.goto("/about");
      await page.goto("/courses/gxsj");
      const url = page.url();
      await page
        .locator("details[data-timeframe-popover] summary")
        .first()
        .click();
      const panel = page
        .locator("details[data-timeframe-popover][open] .popover-panel")
        .first();
      await expect(panel).toBeVisible();
      if (way === "close button") {
        await panel.locator("[data-closes-sheet]").dblclick();
      } else {
        await page.mouse.click(10, 10);
      }
      await expect(panel).toBeHidden();
      expect(page.url()).toBe(url);

      await page.goBack();
      await expect(page).toHaveURL(/\/about$/);
    });
  }

  // A popup opened over an open menu takes the menu's entry: the menu
  // closes and one Back closes the new popup, then one leaves the page.
  test("a menu opened over a menu takes its entry", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "phone", "the sheet covers the page");
    await page.goto("/about");
    await page.goto("/courses/gxsj");
    const url = page.url();
    await page
      .locator("details[data-timeframe-popover] summary")
      .first()
      .click();
    const report = page.locator("details.report summary:visible").first();
    await report.scrollIntoViewIfNeeded();
    await report.click();
    const panel = page.locator("details.report[open] .report-panel").first();
    await expect(panel).toBeVisible();
    await expect(
      page.locator("details[data-timeframe-popover][open]"),
    ).toHaveCount(0);

    await page.goBack();
    await expect(panel).toBeHidden();
    expect(page.url()).toBe(url);
    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
  });

  test("a sheet opened over a menu takes its entry", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "phone", "the sheet covers the page");
    await page.goto("/about");
    await page.goto("/courses/gxsj");
    const url = page.url();
    await expect(
      page.locator("dialog#compare-picker[data-ready]"),
    ).toBeAttached();
    await page
      .locator("details[data-timeframe-popover] summary")
      .first()
      .click();
    await page.locator("[data-compare-picker]:visible").first().click();
    const sheet = page.locator("dialog#compare-picker");
    await expect(sheet).toBeVisible();
    await expect(
      page.locator("details[data-timeframe-popover][open]"),
    ).toHaveCount(0);

    await page.goBack();
    await expect(sheet).toBeHidden();
    expect(page.url()).toBe(url);
    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
  });
});
