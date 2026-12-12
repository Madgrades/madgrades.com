import { expect, test, type BrowserContext } from "@playwright/test";

// PSYCH 202 is #4 on UW's 2025-26 list of UW's largest courses, and the
// 2026-27 Guide prints four designations for it; COMP SCI 252 / E C E 252's
// heading wraps on a phone. Both are in the e2e fixture (e2e/fixture/).
const psychology = "/courses/ngri/introduction-to-psychology";
const computerEngineering =
  "/courses/ixjw/introduction-to-computer-engineering";

async function turnOn(
  context: BrowserContext,
  baseURL: string | undefined,
  names: readonly string[],
): Promise<void> {
  await context.addCookies([
    { name: "mg_labs", value: names.join("_"), url: baseURL ?? "" },
  ]);
}

test.describe("Labs course tags", { tag: "@journey:course" }, () => {
  test("with both off, the course page has no tags and none of their CSS", async ({
    page,
  }) => {
    const response = await page.goto(psychology);
    const html = (await response?.text()) ?? "";
    expect(html).not.toContain("data-enrollment-rank");
    expect(html).not.toContain("data-catalog-tags");
    expect(html).not.toContain(".course-tag-note{");
    expect(html).not.toContain("at UW by enrollment");
  });

  test("the enrollment rank tag sits under the name and opens to its source", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOn(context, baseURL, ["enrollment-rank"]);
    await page.goto(psychology);
    const tag = page.locator(".course-heading [data-enrollment-rank]");
    const summary = tag.locator(":scope > summary");
    await expect(summary).toHaveText("#4 at UW by enrollment (2025–26)");
    await expect(page.locator("[data-catalog-tags]")).toHaveCount(0);
    const source = tag.locator(".course-tag-source");
    await expect(source).toBeHidden();
    await summary.click();
    await expect(source).toBeVisible();
    await expect(source).toContainText("UW's enrollment report");
    await expect(source).not.toContainText("DAPIR");
    await expect(
      source.getByRole("link", {
        name: /UW's official enrollment report, 2025–26/,
      }),
    ).toHaveAttribute("href", /^https:\/\/uwmadison\.box\.com\//);
    await expect(
      source.getByRole("link", { name: "Saved copy" }),
    ).toHaveAttribute(
      "href",
      /^https:\/\/github\.com\/Madgrades\/madgrades-pdf-archive\/blob\//,
    );
    await expect(source.getByText("Report a data issue")).toBeVisible();
  });

  test("catalog tags sit under the grade chart with one disclaimer", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOn(context, baseURL, ["catalog-tags"]);
    await page.goto(psychology);
    await expect(page.locator("[data-enrollment-rank]")).toHaveCount(0);
    const tags = page.locator("[data-catalog-tags]");
    await expect(tags.locator("li")).toHaveText([
      "Gen Ed: Social & Behavioral Science",
      "Breadth: Social Science",
      "Level: Elementary",
      "L&S credit",
    ]);
    await expect(page.getByText("Not official, and may be wrong")).toHaveCount(
      1,
    );
    await expect(
      tags.getByRole("link", { name: "Degree Audit (DARS)" }),
    ).toHaveAttribute("href", "https://registrar.wisc.edu/dars/");
    await expect(
      tags.getByRole("link", { name: "Guide", exact: true }),
    ).toHaveAttribute("href", "https://guide.wisc.edu/search/?P=PSYCH%20202");
    await expect(
      tags.getByRole("link", { name: "2026–27 Guide, page 3100" }),
    ).toHaveAttribute(
      "href",
      "https://guide.wisc.edu/pdf/courses.pdf#page=3100",
    );
    await expect(
      tags.getByRole("link", { name: "Saved copy" }),
    ).toHaveAttribute(
      "href",
      /^https:\/\/github\.com\/Madgrades\/madgrades-pdf-archive\/blob\/.+\/courses\.pdf$/,
    );
    await expect(tags.getByText("Report a data issue")).toHaveCount(1);
    const chart = await page.locator("#grade-chart").boundingBox();
    const block = await tags.boundingBox();
    expect(block?.y ?? 0).toBeGreaterThan(
      (chart?.y ?? 0) + (chart?.height ?? 0),
    );
  });

  test("with both on, the name, GPA and grade chart still fit a phone's first screen", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOn(context, baseURL, ["enrollment-rank", "catalog-tags"]);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(computerEngineering);
    await expect(page.locator("[data-enrollment-rank]")).toBeVisible();
    for (const locator of [
      page.getByRole("heading", { level: 1 }),
      page.locator(".course-heading .gpa"),
      page.locator("#grade-chart"),
    ]) {
      const box = await locator.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? Infinity)).toBeLessThanOrEqual(
        812,
      );
    }
  });
});
