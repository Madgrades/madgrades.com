import { expect, test } from "@playwright/test";

const algorithms = "gxsj";
const linearAlgebra = "gmup";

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
    await expect(page.locator(".shortlist-col")).toHaveCount(2);
    await expect(page.locator(".shortlist-ticks")).toHaveCount(2);
    await expect(
      page.getByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeVisible();
    await expect(page.getByText(/students a year/).first()).toBeVisible();

    await page
      .getByRole("button", {
        name: "Remove Introduction to Algorithms from shortlist",
      })
      .click();
    await expect(page.locator(".shortlist-col")).toHaveCount(1);

    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page.getByText("No courses saved yet")).toBeVisible();
  });

  test("shared ?courses= URL renders side by side in a fresh browser and can be saved", async ({
    page,
  }) => {
    await page.goto(`/shortlist?courses=${algorithms},${linearAlgebra}`);
    await expect(page.getByText("Shared shortlist")).toBeVisible();
    await expect(page.locator(".shortlist-col")).toHaveCount(2);
    await expect(
      page.getByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: "Elementary Matrix and Linear Algebra",
      }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Save to my shortlist" }).click();
    await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

    await page.goto("/shortlist");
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
      page.getByRole("link", { name: "Introduction to Algorithms" }),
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
      page.getByRole("link", { name: "Introduction to Algorithms" }),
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
});
