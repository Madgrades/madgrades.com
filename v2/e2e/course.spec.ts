import { expect, test } from "@playwright/test";
import { pick, picker } from "./option-select.ts";

/**
 * COMP SCI 577's code, its URL, its v2 UUID and a v1 UUID it replaced. Every
 * course here is in the e2e fixture (e2e/fixture/), with its release IDs.
 */
const algorithms = "gxsj";
const algorithmsUrl = "/courses/gxsj/introduction-to-algorithms";
const algorithmsUuid = "641b1ff9-9047-3bfe-ada1-1cb95eb9c07a";
const legacyAlgorithms = "1f36cc02-0eee-3fcf-be09-1ad17aecf83c";
const linearAlgebra = "gmup";

test.describe("course", { tag: "@journey:course" }, () => {
  test("shows the grade chart, the GPA over time and the range", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Introduction to Algorithms",
    );
    await expect(page.locator("#grade-chart")).toBeVisible();
    await expect(page.locator(".gpa-chart")).toBeVisible();
    await expect(page.getByText(/^Fall 1996 to /).first()).toBeVisible();
    await expect(page).toHaveTitle(/Introduction to Algorithms/);
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description).toContain("COMP SCI 577");
  });

  test("picking a semester puts termCode in the URL", async ({ page }) => {
    await page.goto(algorithmsUrl);
    await pick(picker(page, "Semesters"), "Fall 2024");
    await expect(page).toHaveURL(/termCode=1252/);
    await expect(
      page
        .getByText("Introduction to Algorithms: Cumulative vs. Fall 2024")
        .first(),
    ).toBeVisible();
  });

  test("instructor small multiples focus on tap and link names to profiles", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);
    const grid = page.locator(".course-instructors");
    await expect(grid).toBeVisible();
    await expect(grid.locator(".ci-tile:visible")).toHaveCount(6);
    await expect(grid.locator(".ci-tile:visible svg.ci-chart")).toHaveCount(6);

    // Tapping Marc Renault's tile focuses him beside the course.
    await grid
      .getByRole("link", { name: "Filter chart by MARC RENAULT" })
      .click();
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(
      page
        .getByText("Introduction to Algorithms: Cumulative vs. MARC RENAULT")
        .first(),
    ).toBeVisible();
    await expect(
      grid.getByRole("link", {
        name: "Showing MARC RENAULT, clear chart filter",
      }),
    ).toHaveAttribute("aria-current", "true");

    // Tapping his name opens his instructor page.
    await grid.getByRole("link", { name: "MARC RENAULT", exact: true }).click();
    await expect(page).toHaveURL("/instructors/vzghw/marc-renault");
  });

  test("a v1 course ID redirects to the course", async ({ page }) => {
    const response = await page.request.get(`/courses/${legacyAlgorithms}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(algorithmsUrl);
  });

  test("a v2 course ID redirects to the course's code", async ({ page }) => {
    const response = await page.request.get(`/courses/${algorithmsUuid}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(algorithmsUrl);
  });

  test("the code alone is the canonical URL, and any other label moves", async ({
    page,
  }) => {
    const bare = await page.request.get(`/courses/${algorithms}`, {
      maxRedirects: 0,
    });
    expect(bare.status()).toBe(200);
    expect(await bare.text()).toContain(
      `<link rel="canonical" href="https://madgrades.com/courses/${algorithms}">`,
    );
    const old = await page.request.get(
      `/courses/${algorithms}/intro-to-algorithms?termCode=1252`,
      { maxRedirects: 0 },
    );
    expect(old.status()).toBe(301);
    expect(old.headers().location).toBe(`${algorithmsUrl}?termCode=1252`);
  });

  test("a listing goes to the course listed that way now", async ({ page }) => {
    const response = await page.request.get("/courses/comp-sci-577", {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe(algorithmsUrl);
  });

  test("an instructor's ID redirects to their code", async ({ page }) => {
    const response = await page.request.get("/instructors/0006043085", {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe("/instructors/vzghw/marc-renault");
  });

  test("text stuck to a course ID redirects to the course", async ({
    page,
  }) => {
    const response = await page.request.get(
      `/courses/${algorithmsUuid}%20Hey%20ever%20since..?termCode=1172`,
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(`${algorithmsUrl}?termCode=1172`);
  });

  test("compares two courses side by side", async ({ page }) => {
    await page.goto(algorithmsUrl);
    await page
      .getByRole("link", { name: "Compare with another course" })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/search\\?compareWith=${algorithms}`),
    );
    await page.goto(`/search?compareWith=${algorithms}&query=linear%20algebra`);
    await page
      .getByRole("link", { name: "Compare with this course" })
      .first()
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/courses/${algorithms}\\?compareWith=`),
    );
    await expect(
      page.getByRole("link", { name: "Remove comparison" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Replace course" }),
    ).toHaveCount(2);
    await page.goto(`/courses/${algorithms}?compareWith=${linearAlgebra}`);
    const legend = page.locator(".gpa-chart .legend");
    const plot = page.locator(".gpa-chart .plot");
    const xTicks = page.locator(".gpa-chart .x-ticks");
    await expect(legend).toBeVisible();
    const [legendBox, plotBox, xTicksBox] = await Promise.all([
      legend.boundingBox(),
      plot.boundingBox(),
      xTicks.boundingBox(),
    ]);
    expect(legendBox).not.toBeNull();
    expect(plotBox).not.toBeNull();
    expect(xTicksBox).not.toBeNull();
    if (legendBox && plotBox && xTicksBox) {
      expect(legendBox.y + legendBox.height).toBeLessThanOrEqual(plotBox.y + 1);
      expect(legendBox.y + legendBox.height).toBeLessThanOrEqual(xTicksBox.y);
    }
    await pick(picker(page, "Semesters").nth(1), "Fall 2025");
    await expect(page).toHaveURL(/course2TermCode=1262/);
    await expect(page).toHaveURL(new RegExp(`compareWith=${linearAlgebra}`));
  });

  test("switches GPA by term between Bars, Dots, and Table views", async ({
    page,
  }) => {
    await page.goto(algorithmsUrl);
    const card = page.locator("#gpa-by-term");
    await expect(card).toBeVisible();
    const barsBtn = card.getByRole("button", { name: "Bars", exact: true });
    const dotsBtn = card.getByRole("button", { name: "Dots", exact: true });
    const tableBtn = card.getByRole("button", { name: "Table", exact: true });
    await expect(barsBtn).toHaveAttribute("aria-pressed", "true");
    await expect(card.locator(".bars-ticks")).toBeVisible();
    await expect(card.locator(".dots-ticks")).toBeHidden();

    await dotsBtn.click();
    await expect(card).toHaveAttribute("data-view", "dots");
    await expect(dotsBtn).toHaveAttribute("aria-pressed", "true");
    await expect(barsBtn).toHaveAttribute("aria-pressed", "false");
    await expect(card.locator(".dots-ticks")).toBeVisible();
    await expect(card.locator(".bars-ticks")).toBeHidden();

    await tableBtn.click();
    await expect(card).toHaveAttribute("data-view", "table");
    await expect(card.locator("table")).toBeVisible();

    await barsBtn.click();
    await expect(card).not.toHaveAttribute("data-view");
    await expect(card.locator(".bars-ticks")).toBeVisible();
  });

  test("clicking a GPA by term bar or dot filters by semester and toggles off", async ({
    page,
  }, testInfo) => {
    await page.goto(`${algorithmsUrl}?instructorId=0006043085`);
    const card = page.locator("#gpa-by-term");
    const fallLink = card.getByRole("link", { name: "Filter by Fall 2024" });
    await fallLink.click();
    if (testInfo.project.name === "phone") {
      await expect(fallLink).toHaveAttribute("data-tip-open", "true");
      await fallLink.click();
    }
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).toHaveURL(/termCode=1252/);
    const activeLink = card.getByRole("link", {
      name: "Showing Fall 2024, clear term filter",
    });
    await expect(activeLink).toHaveAttribute("aria-current", "true");

    // Clicking the active semester in Dots view clears termCode while keeping instructorId.
    await card.getByRole("button", { name: "Dots", exact: true }).click();
    await activeLink.click();
    if (testInfo.project.name === "phone") {
      await expect(activeLink).toHaveAttribute("data-tip-open", "true");
      await activeLink.click();
    }
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).not.toHaveURL(/termCode=/);
  });

  test("clicking an offered term in When it's offered filters by semester", async ({
    page,
  }) => {
    await page.goto(`${algorithmsUrl}?instructorId=0006043085`);
    const offering = page.locator(".offering-pattern");
    await expect(offering).toBeVisible();
    await offering.getByRole("link", { name: "Filter by Fall 2024" }).click();
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).toHaveURL(/termCode=1252/);
    const activeCell = offering.getByRole("link", {
      name: "Showing Fall 2024, clear term filter",
    });
    await expect(activeCell).toHaveAttribute("aria-current", "true");

    await activeCell.click();
    await expect(page).toHaveURL(/instructorId=0006043085/);
    await expect(page).not.toHaveURL(/termCode=/);
  });

  test("an unknown course is a 404", async ({ page }) => {
    const response = await page.goto(
      "/courses/00000000-0000-0000-0000-000000000000",
    );
    expect(response?.status()).toBe(404);
  });
});
