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

test.describe("Course details", { tag: "@journey:course" }, () => {
  test("a course off UW's largest-courses list, with catalog tags off, has no details section and none of its CSS", async ({
    page,
  }) => {
    // COMP SCI 566 isn't on the 2025-26 list in the fixture.
    const response = await page.goto(
      "/courses/pmlx/introduction-to-computer-vision",
    );
    const html = (await response?.text()) ?? "";
    expect(html).not.toContain("data-enrollment-rank");
    expect(html).not.toContain("data-catalog-tags");
    expect(html).not.toContain("course-tags");
    expect(html).not.toContain(".course-tag-rank{");
    expect(html).not.toContain("at UW-Madison by fall and spring enrollment");
  });

  test("the enrollment rank is plain text under the grade chart, its source on the source line", async ({
    page,
  }) => {
    await page.goto(psychology);
    await expect(
      page.locator(".course-heading [data-enrollment-rank]"),
    ).toHaveCount(0);
    const block = page.locator(".course-tags");
    await expect(
      block.getByRole("heading", { level: 2, name: "Course details" }),
    ).toBeVisible();
    // Only the rank's row, labelled "Size".
    await expect(block.locator("dt")).toHaveText(["Size"]);
    const rank = block.locator("[data-enrollment-rank]");
    await expect(rank).toHaveText(
      "#4 at UW-Madison by fall and spring enrollment in 2025\u2060–\u206026",
    );
    await expect(block.locator("dd").first()).toContainText(
      "Summer isn't counted, and a student who takes the course both terms counts twice.",
    );
    // Plain text: nothing to click, focus or hover, and nothing hidden.
    await expect(rank.locator("a, button, summary, [tabindex]")).toHaveCount(0);
    await expect(block.locator("details:not(.report)")).toHaveCount(0);
    await expect(page.locator("[data-catalog-tags]")).toHaveCount(0);
    const report = block.getByRole("link", {
      name: "Size rank: 2025\u2060–\u206026 enrollment report",
    });
    await expect(report).toBeVisible();
    await expect(report).toHaveAttribute(
      "href",
      "/sources/enrollment-report/2025-26.xlsx",
    );
    // "Source:" shares the link's line and never sits alone.
    const labelBox = await block.getByText("Source:").boundingBox();
    const reportBox = await report.boundingBox();
    const middle = (box: typeof reportBox) =>
      (box?.y ?? 0) + (box?.height ?? 0) / 2;
    expect(Math.abs(middle(labelBox) - middle(reportBox))).toBeLessThan(4);
    await expect(block.getByText("Report a data issue")).toHaveCount(1);
  });

  test("Course details is a page section like the ones below it, with labelled rows", async ({
    page,
    context,
    baseURL,
  }, info) => {
    await turnOn(context, baseURL, ["catalog-tags"]);
    await page.goto(psychology);
    const block = page.locator(".course-tags");
    await expect(block.locator("dt")).toHaveText([
      "Size",
      "Gen Ed",
      "Breadth",
      "Level",
      "L&S credit",
    ]);
    const layout = await page.evaluate(() => {
      const card = document
        .querySelector("#grade-chart")
        ?.closest(".chart-card");
      const tags = document.querySelector(".course-tags");
      const below = document.querySelector(".course-tags ~ .course-details");
      const heading = tags?.querySelector("h2");
      const nextHeading = below?.querySelector("h2");
      const main = card?.parentElement;
      if (!card || !tags || !below || !heading || !nextHeading || !main) {
        return undefined;
      }
      const style = (el: Element) => getComputedStyle(el);
      return {
        // One column gap below the chart card, no margin stacked on it.
        gap:
          tags.getBoundingClientRect().top -
          card.getBoundingClientRect().bottom,
        section: parseFloat(style(main).rowGap),
        // The same divider, padding and heading type as Instructors below.
        border: [style(tags).borderTopWidth, style(tags).borderTopColor],
        nextBorder: [style(below).borderTopWidth, style(below).borderTopColor],
        padding: style(tags).paddingTop,
        nextPadding: style(below).paddingTop,
        heading: [style(heading).fontFamily, style(heading).fontSize],
        nextHeading: [
          style(nextHeading).fontFamily,
          style(nextHeading).fontSize,
        ],
      };
    });
    expect(layout?.gap).toBeCloseTo(layout?.section ?? -1, 0);
    expect(layout?.border).toEqual(layout?.nextBorder);
    expect(layout?.padding).toBe(layout?.nextPadding);
    expect(layout?.heading).toEqual(layout?.nextHeading);
    // Labels sit left of their values on desktop and above them on a phone.
    const label = await block.locator("dt").first().boundingBox();
    const value = await block.locator("dd").first().boundingBox();
    if (info.project.name === "phone") {
      expect(value?.y ?? 0).toBeGreaterThanOrEqual(
        (label?.y ?? 0) + (label?.height ?? 0) - 1,
      );
    } else {
      expect(value?.x ?? 0).toBeGreaterThan(
        (label?.x ?? 0) + (label?.width ?? 0),
      );
      expect(Math.abs((value?.y ?? 0) - (label?.y ?? 100))).toBeLessThan(8);
    }
  });

  test("catalog tags sit under the grade chart with one disclaimer", async ({
    page,
    context,
    baseURL,
  }, info) => {
    await turnOn(context, baseURL, ["catalog-tags"]);
    await page.goto(psychology);
    // One labelled row per designation, each with the catalog's meaning
    // under its value, and no chips.
    const block = page.locator(".course-tags");
    const tags = page.locator("[data-catalog-tags]");
    await expect(tags.locator("dt")).toHaveText([
      "Gen Ed",
      "Breadth",
      "Level",
      "L&S credit",
    ]);
    await expect(tags.locator("dd")).toHaveText([
      /^Social & Behavioral Science\s*Individual and group behavior/,
      /^Social Science\s*Using data to study people/,
      /^Elementary\s*Introductory; usually open to all students/,
      /^Counts as liberal arts and science credit\s*Builds the College of Letters & Science's liberal arts/,
    ]);
    await expect(block.locator(".stat-badge")).toHaveCount(0);
    // Each note fits one line on desktop and two on a phone.
    const lines = await tags
      .locator(".course-tag-gloss")
      .evaluateAll((notes) =>
        notes.map((note) =>
          Math.round(
            note.getBoundingClientRect().height /
              parseFloat(getComputedStyle(note).lineHeight),
          ),
        ),
      );
    const most = info.project.name === "phone" ? 2 : 1;
    for (const count of lines) {
      expect(count).toBeLessThanOrEqual(most);
    }
    // The notes cite the catalog's definitions pages, in the archived copy.
    await expect(
      block.getByRole("link", {
        name: "What these tags mean: 2026\u2060–\u206027 course catalog, pages 4–6",
      }),
    ).toHaveAttribute("href", `${guideCopy}#page=4`);
    await expect(page.getByText("Not official, and may be wrong")).toHaveCount(
      1,
    );
    // The disclaimer and source line are the section's, after the rows.
    await expect(
      block.getByRole("link", { name: "Degree Audit (DARS)" }),
    ).toHaveAttribute("href", "https://registrar.wisc.edu/dars/");
    await expect(
      block.getByRole("link", {
        name: "course catalog (the Guide)",
        exact: true,
      }),
    ).toHaveAttribute("href", "https://guide.wisc.edu/search/?P=PSYCH%20202");
    // Madgrades' copy opens inline on the site, at the page: the Guide no
    // longer serves its own PDFs.
    const saved = block.getByRole("link", {
      name: "This course's listing: 2026\u2060–\u206027 course catalog, page 3100",
    });
    await expect(saved).toHaveAttribute("href", `${guideCopy}#page=3100`);
    await expect(
      block.getByRole("link", { name: "Archived copy (PDF)" }),
    ).toHaveCount(0);
    await expect(saved).toHaveAttribute(
      "title",
      "Madgrades' archived copy of this document, in case UW-Madison's link changes",
    );
    // "Source:" sits on the first source link's line, not alone above it.
    const labelBox = await block.getByText("Source:").boundingBox();
    const linkBox = await block
      .getByRole("link", {
        name: "This course's listing: 2026\u2060–\u206027 course catalog, page 3100",
      })
      .boundingBox();
    expect(Math.abs((labelBox?.y ?? 0) - (linkBox?.y ?? 100))).toBeLessThan(
      (linkBox?.height ?? 0) / 2,
    );
    await expect(block.getByText("Report a data issue")).toHaveCount(1);
    const chart = await page.locator("#grade-chart").boundingBox();
    const tagsBox = await tags.first().boundingBox();
    expect(tagsBox?.y ?? 0).toBeGreaterThan(
      (chart?.y ?? 0) + (chart?.height ?? 0),
    );
  });

  test("the Guide's archived copy opens inline as a PDF", async ({
    request,
  }) => {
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

  test("UW's enrollment report's archived copy downloads from the site", async ({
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
