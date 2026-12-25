import { expect, test } from "@playwright/test";
import { isLab } from "./labs.ts";

const algorithms = "gxsj";
const linearAlgebra = "gmup";
const physics104 = "kxsx";
const machiavelli = "qtum";
const comics = "bqbb";
const specialTopics = "135eab6d-cc64-336a-ab6f-91922945f14e";

test.describe("shortlist", { tag: "@journey:course" }, () => {
  test("save from search and course page, compare side by side, and remove", async ({
    page,
  }) => {
    await page.goto("/search?query=linear+algebra");
    const firstSave = page.locator("[data-shortlist-save]").first();
    await expect(firstSave).toBeVisible();
    await firstSave.click();
    await expect(firstSave).toHaveAttribute("aria-pressed", "true");

    await page.goto(`/courses/${algorithms}`);
    const headerSave = page.locator(
      "header.course-heading [data-shortlist-save]",
    );
    await expect(headerSave).toBeVisible();
    await headerSave.click();
    await expect(headerSave).toHaveAttribute("aria-pressed", "true");

    await expect(
      page.locator(".site-header [data-shortlist-count]").first(),
    ).toHaveText("2");

    await page.goto("/shortlist");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "My shortlist",
    );
    await expect(page.locator(".shortlist-col")).toHaveCount(2);
    await expect(page.getByRole("button", { name: "Columns" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      page.getByRole("link", {
        name: "Introduction to Algorithms",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByText(/\/yr/).first()).toBeVisible();
    await expect(page.getByText("500-level").first()).toBeVisible();

    await page.getByRole("button", { name: "Cards" }).click();
    await expect(page.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator(".shortlist-chart")).toHaveCount(2);
    await expect(
      page.getByText(/students graded a year/).first(),
    ).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Columns" }).click();
    await expect(page.getByRole("button", { name: "Columns" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page
      .getByRole("button", {
        name: "Remove Introduction to Algorithms from shortlist",
      })
      .click();
    await expect(page.locator(".shortlist-col")).toHaveCount(1);

    await page.getByRole("button", { name: /^Clear \(\d+\)$/ }).click();
    await expect(page.getByText("No courses saved yet")).toBeVisible();
  });

  test("Columns mode fits 2 columns side by side on phone and scrolls horizontally with 4 courses", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout check");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      `/shortlist?courses=${algorithms},${linearAlgebra},${physics104},${specialTopics}`,
    );

    const cols = page.locator(".shortlist-col");
    await expect(cols).toHaveCount(4);

    const firstBox = await cols.nth(0).boundingBox();
    const secondBox = await cols.nth(1).boundingBox();
    expect(firstBox).not.toBeNull();
    expect(secondBox).not.toBeNull();
    if (firstBox !== null && secondBox !== null) {
      expect(Math.abs(firstBox.y - secondBox.y)).toBeLessThan(2);
      expect(secondBox.x).toBeGreaterThan(firstBox.x);
      expect(secondBox.x + secondBox.width).toBeLessThanOrEqual(390);
    }

    const scrollWrap = page.locator(".shortlist-table-scroll");
    const metrics = await scrollWrap.evaluate((el) => {
      el.scrollLeft = 200;
      return {
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        scrollLeft: el.scrollLeft,
        docScrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(metrics.docScrollWidth).toBeLessThanOrEqual(390);
    expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
    expect(metrics.scrollLeft).toBeGreaterThan(0);
  });

  test("shared ?courses= URL shows Shared Shortlist, live bookmarks, and non-destructive remove", async ({
    page,
  }) => {
    await page.goto(
      `/shortlist?courses=${algorithms},${linearAlgebra},${physics104}`,
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Shared shortlist",
    );
    await expect(page.getByText("Viewing a shared list")).toBeVisible();
    await expect(page.locator(".shortlist-col")).toHaveCount(3);

    // Toggle a single course's bookmark into personal localStorage.
    const algoBookmark = page.getByRole("button", {
      name: "Save Introduction to Algorithms to my shortlist",
    });
    await expect(algoBookmark).toHaveAttribute("aria-pressed", "false");
    await algoBookmark.click();
    await expect(
      page.getByRole("button", {
        name: "Remove Introduction to Algorithms from my shortlist",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    // Removing a course from the shared view updates the URL without removing it from localStorage.
    await page
      .getByRole("button", {
        name: "Remove General Physics from shortlist",
      })
      .click();
    await expect(page.locator(".shortlist-col")).toHaveCount(2);
    await expect(page).toHaveURL(
      new RegExp(`/shortlist\\?courses=${algorithms},${linearAlgebra}$`),
    );

    // Save all adds the remaining shown courses and lights up every bookmark.
    await page
      .getByRole("button", { name: "Save all to my shortlist" })
      .click();
    await expect(
      page.getByRole("button", { name: "All saved" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", {
        name: "Remove Elementary Matrix and Linear Algebra from my shortlist",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    // Removing algorithms from the shared view leaves it in personal shortlist.
    await page
      .getByRole("button", {
        name: "Remove Introduction to Algorithms from shortlist",
      })
      .click();
    await expect(page.locator(".shortlist-col")).toHaveCount(1);
    await expect(page).toHaveURL(
      new RegExp(`/shortlist\\?courses=${linearAlgebra}$`),
    );

    await page.getByRole("link", { name: "View my shortlist" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "My shortlist",
    );
    await expect(page.locator(".shortlist-col")).toHaveCount(2);
  });

  test("without JavaScript, /shortlist says it needs JavaScript while shared URLs render", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    await page.goto("/shortlist");
    await expect(page.getByText(/Shortlist needs JavaScript/)).toBeVisible();

    await page.goto(`/shortlist?courses=${algorithms},${linearAlgebra}`);
    await expect(page.locator(".shortlist-col")).toHaveCount(2);
    await expect(
      page.getByRole("link", {
        name: "Introduction to Algorithms",
        exact: true,
      }),
    ).toBeVisible();

    await context.close();
  });

  test("existing ?compareWith= comparison URL keeps working", async ({
    page,
  }) => {
    await page.goto(`/courses/${algorithms}?compareWith=${linearAlgebra}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Compare courses",
    );
    await expect(page.locator(".grade-chart.paired")).toBeVisible();
  });

  test("inline Add a course picker adds courses directly on /shortlist", async ({
    page,
  }) => {
    await page.goto("/shortlist");
    await expect(page.getByText("No courses saved yet")).toBeVisible();

    const picker = page.getByRole("combobox", { name: "Add a course" });
    await expect(picker).toBeVisible();
    await picker.fill("algorithms");
    const algoOption = page
      .getByRole("listbox", { name: "Add a course" })
      .getByRole("option", { name: /Introduction to Algorithms/ })
      .first();
    await expect(algoOption).toBeVisible();
    await algoOption.click();

    await expect(page.locator(".shortlist-col")).toHaveCount(1);
    await expect(
      page.getByRole("link", {
        name: "Introduction to Algorithms",
        exact: true,
      }),
    ).toBeVisible();

    const toolbarPicker = page.getByRole("combobox", { name: "Add a course" });
    await toolbarPicker.fill("linear algebra");
    const linearOption = page
      .getByRole("listbox", { name: "Add a course" })
      .getByRole("option", { name: /Linear Algebra/ })
      .first();
    await expect(linearOption).toBeVisible();
    await linearOption.click();

    await expect(page.locator(".shortlist-col")).toHaveCount(2);
    await expect(
      page.getByRole("link", { name: /Linear Algebra/ }).first(),
    ).toBeVisible();
  });

  test("tapping Save on a cross-listed course keeps the pill pinned top-right on mobile", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone widths only");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/courses/ixjw/introduction-to-computer-engineering");

    const saveBtn = page.locator("header.course-heading [data-shortlist-save]");
    await expect(saveBtn).toBeVisible();
    const before = await saveBtn.boundingBox();
    expect(before).not.toBeNull();

    await saveBtn.click();
    await expect(saveBtn).toHaveAttribute("aria-pressed", "true");
    const after = await saveBtn.boundingBox();
    expect(after).not.toBeNull();

    if (before !== null && after !== null) {
      expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(0.5);
      expect(after.x + after.width).toBeLessThanOrEqual(360);
    }
  });

  test("Cards mode aligns codes, titles, GPA, histograms, and offering facts across a row", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "multi-column row check");
    await page.goto(
      `/shortlist?courses=${machiavelli},${comics},${physics104}&view=cards`,
    );

    const cards = page.locator(".shortlist-grid .shortlist-col");
    await expect(cards).toHaveCount(3);

    const selectors = [
      ".shortlist-col-top",
      ".shortlist-title",
      ".shortlist-gpa-block",
      ".shortlist-chart",
      ".shortlist-facts",
    ] as const;

    for (const selector of selectors) {
      const [first, second, third] = await Promise.all([
        cards.nth(0).locator(selector).boundingBox(),
        cards.nth(1).locator(selector).boundingBox(),
        cards.nth(2).locator(selector).boundingBox(),
      ]);
      expect(first).not.toBeNull();
      expect(second).not.toBeNull();
      expect(third).not.toBeNull();
      if (first !== null && second !== null && third !== null) {
        expect(Math.abs(first.y - second.y)).toBeLessThan(1);
        expect(Math.abs(first.y - third.y)).toBeLessThan(1);
        if (selector === ".shortlist-chart") {
          expect(
            Math.abs(first.y + first.height - (second.y + second.height)),
          ).toBeLessThan(1);
          expect(
            Math.abs(first.y + first.height - (third.y + third.height)),
          ).toBeLessThan(1);
        }
      }
    }
  });

  test("AVG GPA numerals stay top-aligned across columns even when one course has a fallback notice", async ({
    page,
  }) => {
    await page.goto(
      `/shortlist?courses=${algorithms},${linearAlgebra},${physics104}`,
    );
    const gpaCells = page.locator(
      ".shortlist-spec-row-gpa .shortlist-gpa-cell",
    );
    await expect(gpaCells).toHaveCount(3);

    // Inject a multi-line fallback notice into the middle course cell to verify
    // neighboring GPA numerals stay locked to the exact same top baseline.
    await gpaCells.nth(1).evaluate((el) => {
      const notice = document.createElement("span");
      notice.className = "shortlist-fallback-notice";
      notice.textContent = "Last taught Spring 2000, so this shows all years.";
      el.appendChild(notice);
    });

    const numerals = page.locator(".shortlist-spec-row-gpa .shortlist-gpa-val");
    const [first, second, third] = await Promise.all([
      numerals.nth(0).boundingBox(),
      numerals.nth(1).boundingBox(),
      numerals.nth(2).boundingBox(),
    ]);
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(third).not.toBeNull();
    if (first !== null && second !== null && third !== null) {
      expect(Math.abs(first.y - second.y)).toBeLessThan(1);
      expect(Math.abs(first.y - third.y)).toBeLessThan(1);
    }
  });

  test("Share button on /shortlist opens QR drawer with courses and view params", async ({
    page,
  }) => {
    await page.goto(
      `/shortlist?courses=${algorithms},${linearAlgebra}&view=cards`,
    );
    await page.getByRole("button", { name: "Share" }).click();

    const drawer = page.locator("[data-share-drawer]");
    await expect(drawer).toBeVisible();
    await expect(drawer.locator("[data-share-qr] svg")).toBeVisible();
    await expect(drawer.locator("[data-share-url-preview]")).toContainText(
      `/shortlist?courses=${algorithms},${linearAlgebra}&view=cards`,
    );

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });

  test("shortlist dagger opens its footnote on the shortlist, which links the course's reports with the range", async ({
    page,
  }) => {
    await page.goto(
      `/shortlist?courses=${algorithms},${linearAlgebra}&range=5y`,
    );
    const dagger = page.getByRole("link", {
      name: "View GPA calculation and sources for Introduction to Algorithms",
    });
    await expect(dagger).toHaveAttribute("href", `#sources-${algorithms}`);
    await dagger.click();
    const footnote = page.locator(`#sources-${algorithms}`);
    await expect(footnote).toBeFocused();
    await expect(footnote).toContainText("Introduction to Algorithms");
    await footnote
      .getByRole("link", {
        name: "Registrar grade reports for Introduction to Algorithms",
      })
      .click();
    await page.waitForURL(
      "**/courses/gxsj/introduction-to-algorithms?range=5y#sources",
    );
    const sources = page.locator("details#sources");
    await expect(sources).toHaveAttribute("open", "");
    await expect(sources.locator("math mfrac")).toBeVisible();
  });
});

test.describe("shortlist catalog details", { tag: "@journey:course" }, () => {
  test("the courses endpoint adds catalog details only with the Labs flag on", async ({
    page,
    context,
    baseURL,
  }) => {
    const details = async (): Promise<unknown[]> => {
      const response = await page.request.get("/shortlist/courses?codes=ngri");
      expect(response.ok()).toBe(true);
      const body = (await response.json()) as {
        courses: {
          genEd?: unknown;
          catalogLevel?: unknown;
          catalogSource?: unknown;
        }[];
      };
      return body.courses.flatMap((course) => [
        course.genEd,
        course.catalogLevel,
        course.catalogSource,
      ]);
    };
    // Launched, every visitor gets them.
    if (isLab("catalog-tags")) {
      expect(await details()).toEqual([undefined, undefined, undefined]);
    }

    await context.addCookies([
      { name: "mg_labs", value: "catalog-tags", url: baseURL ?? "" },
    ]);
    const [genEd, catalogLevel, catalogSource] = await details();
    expect(catalogLevel).toBe("Elementary");
    expect(genEd).toContainEqual(
      expect.objectContaining({
        label: "Core GenEd",
        value: "Social & Behavioral Science",
      }),
    );
    expect(catalogSource).toEqual(
      expect.objectContaining({
        label: expect.stringContaining("course catalog"),
        href: expect.stringMatching(/^\/sources\/guide\/[0-9a-f]{64}\.pdf/),
      }),
    );
  });
});
