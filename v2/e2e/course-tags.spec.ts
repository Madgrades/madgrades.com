import { expect, test, type BrowserContext } from "@playwright/test";

// PSYCH 202 is #4 on UW's 2025-26 list of UW's largest courses, and the
// 2026-27 Guide prints four designations for it. In the e2e fixture
// (e2e/fixture/). e2e/course-above-fold.spec.ts checks the tags move nothing
// above the fold.
const psychology = "/courses/ngri/introduction-to-psychology";

// The 2026-27 spring Guide's courses.pdf, an archive-assets release asset.
const guideCopy =
  "/sources/guide/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf";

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

  test("the enrollment rank tag sits under the grade chart and opens to its source", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOn(context, baseURL, ["enrollment-rank"]);
    await page.goto(psychology);
    await expect(
      page.locator(".course-heading [data-enrollment-rank]"),
    ).toHaveCount(0);
    const tag = page.locator(".course-tags [data-enrollment-rank]");
    const summary = tag.locator(":scope > summary");
    await expect(summary).toHaveText("#4 at UW by enrollment (2025–26)");
    await expect(page.locator("[data-catalog-tags]")).toHaveCount(0);
    const source = tag.locator(".course-tag-source");
    await expect(source).toBeHidden();
    await summary.click();
    await expect(source).toBeVisible();
    await expect(source).toContainText("UW's enrollment report");
    await expect(source).not.toContainText("DAPIR");
    const report = source.getByRole("link", {
      name: "UW enrollment report, 2025–26",
    });
    await expect(report).toHaveAttribute(
      "href",
      /^https:\/\/uwmadison\.box\.com\//,
    );
    const saved = source.getByRole("link", { name: "Saved copy" });
    await expect(saved).toHaveAttribute(
      "href",
      "/sources/enrollment-report/2025-26.xlsx",
    );
    // "Source:" shares the first link's line and never sits alone; the
    // links after it wrap whole when the line is full.
    const labelBox = await source.getByText("Source:").boundingBox();
    const reportBox = await report.boundingBox();
    const middle = (box: typeof reportBox) =>
      (box?.y ?? 0) + (box?.height ?? 0) / 2;
    expect(Math.abs(middle(labelBox) - middle(reportBox))).toBeLessThan(4);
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
      "Counts as liberal arts and science credit in L&S (Letters & Science)",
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
    // Madgrades' copy opens inline on the site, at the same page.
    const saved = tags.getByRole("link", { name: "Saved copy" });
    await expect(saved).toHaveAttribute("href", `${guideCopy}#page=3100`);
    // "Source:" sits on the first source link's line, not alone above it.
    const labelBox = await tags.getByText("Source:").boundingBox();
    const linkBox = await tags
      .getByRole("link", { name: "2026–27 Guide, page 3100" })
      .boundingBox();
    expect(Math.abs((labelBox?.y ?? 0) - (linkBox?.y ?? 100))).toBeLessThan(
      (linkBox?.height ?? 0) / 2,
    );
    await expect(tags.getByText("Report a data issue")).toHaveCount(1);
    const chart = await page.locator("#grade-chart").boundingBox();
    const block = await tags.boundingBox();
    expect(block?.y ?? 0).toBeGreaterThan(
      (chart?.y ?? 0) + (chart?.height ?? 0),
    );
  });

  test("the Guide's saved copy opens inline as a PDF", async ({ request }) => {
    // A range, as a PDF viewer asks for #page=N: the whole file is 75 MB.
    const response = await request.get(guideCopy, {
      headers: { range: "bytes=0-1023" },
    });
    expect([200, 206]).toContain(response.status());
    expect(response.headers()["content-type"]).toBe("application/pdf");
    expect(response.headers()["content-disposition"]).toBe(
      'inline; filename="2026-27-spring-courses.pdf"',
    );
    expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
    expect(
      (await request.get("/sources/guide/" + "0".repeat(64) + ".pdf")).status(),
    ).toBe(404);
  });

  test("UW's enrollment report's saved copy downloads from the site", async ({
    request,
  }) => {
    const response = await request.get(
      "/sources/enrollment-report/2025-26.xlsx",
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    expect(response.headers()["content-disposition"]).toBe(
      'attachment; filename="uw-100-largest-courses-2025-26.xlsx"',
    );
    // A workbook is a zip file.
    expect((await response.body()).subarray(0, 2).toString()).toBe("PK");
    expect(
      (await request.get("/sources/enrollment-report/2030-31.xlsx")).status(),
    ).toBe(404);
  });
});
