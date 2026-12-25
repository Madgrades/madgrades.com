import { expect, test, type BrowserContext } from "@playwright/test";
import { isLab } from "./labs.ts";

// Lists of courses by catalog designation (Labs, `catalog-tags`): the search
// page filtered to a designation, linked from a course page's "Course
// details" rows. In the e2e fixture (e2e/fixture/), the 2026-27 Guide gives
// Core GenEd: Social & Behavioral Science to 8 courses, PSYCH 202 among them.
const psychology = "/courses/ngri/introduction-to-psychology";
const socialScience = "core-gened/social-and-behavioral-science";
const socialList = `/search?designation=${encodeURIComponent(socialScience)}`;
const heading = "Courses tagged Core GenEd: Social & Behavioral Science";

async function turnOnCatalogTags(
  context: BrowserContext,
  baseURL: string | undefined,
): Promise<void> {
  await context.addCookies([
    { name: "mg_labs", value: "catalog-tags", url: baseURL ?? "" },
  ]);
}

test.describe("Catalog designation lists", { tag: "@journey:search" }, () => {
  test("a course's Core GenEd value opens the list of courses with it", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto(psychology);
    const genEd = page
      .locator(".course-tags .course-tag-row")
      .filter({ has: page.locator("dt", { hasText: "Core GenEd" }) });
    // The value is a plain underlined link; its note stays text.
    const link = genEd.getByRole("link", {
      name: "Social & Behavioral Science",
    });
    await expect(link).toHaveAttribute("href", socialList);
    await expect(link).toHaveCSS("text-decoration-line", "underline");
    await expect(genEd.locator(".course-tag-gloss a")).toHaveCount(0);

    await link.click();
    await expect(page).toHaveURL(socialList);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.locator(".designation-note")).toHaveText(
      "For students who started college in Summer 2026 or later",
    );
    await expect(page.locator(".designation-count")).toHaveText("8 courses");
    const cards = page.locator(".course-card");
    await expect(cards).toHaveCount(8);
    await expect(cards.filter({ hasText: "PSYCH 202" })).toHaveCount(1);
    // One line cites the catalog, and "Guide" is always explained.
    // Madgrades' copy of the newest catalog: the Guide no longer serves
    // its own PDFs.
    await expect(
      page.getByRole("link", {
        name: "Course designations: current course catalog",
      }),
    ).toHaveAttribute(
      "href",
      "/sources/guide/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
    );
    await expect(page.locator(".search-page")).not.toContainText(
      /(?<!\(the )\bGuide\b/,
    );
    // Like the course page: not official, and where to check.
    await expect(
      page
        .locator(".designation-disclaimer")
        .getByRole("link", { name: "Degree Audit (DARS)" }),
    ).toHaveAttribute("href", "https://registrar.wisc.edu/dars/");
    // The search page's sorts, and no GPA sort.
    await expect(page.locator('input[name="sort"]')).toHaveCount(3);
    await expect(page.locator(".search-filters").getByText(/GPA/)).toHaveCount(
      0,
    );
    // The designation is a removable chip, like a subject.
    await expect(
      page.getByRole("link", {
        name: "Remove filter Core GenEd: Social & Behavioral Science",
      }),
    ).toHaveAttribute("href", "/search");

    // One Back returns to the course.
    await page.goBack();
    await expect(page).toHaveURL(psychology);
  });

  test("the list keeps the other filters, and its count follows them", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto(`${socialList}&level=200`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    const count = Number(
      /^(\d+)/.exec(
        (await page.locator(".designation-count").textContent()) ?? "",
      )?.[1],
    );
    expect(count).toBeLessThan(8);
    await expect(page.locator(".course-card")).toHaveCount(count);
    // Removing the level keeps the designation.
    await page
      .locator('.quick-filters a[aria-current="true"]', { hasText: "200s" })
      .click();
    await expect(page).toHaveURL(socialList);
    await expect(page.locator(".designation-count")).toHaveText("8 courses");
  });

  test("a list the catalog doesn't have says so and links back to search", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    const response = await page.goto("/search?designation=level%2Fgone");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This course catalog list doesn't exist anymore.",
    );
    // Searching from here leaves the list behind rather than coming back.
    await expect(
      page.locator('form[role="search"] input[name="designation"]'),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Search all courses" }).click();
    await expect(page).toHaveURL("/search");
    await expect(page.locator(".course-card").first()).toBeVisible();
  });

  test("a malformed list is gone too, and a long query keeps a list", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    const malformed = await page.goto("/search?designation=..%2Fetc");
    expect(malformed?.status()).toBe(404);
    const words = "a b c d e f g h i j k l";
    const long = await page.goto(
      `${socialList}&query=${encodeURIComponent(words)}`,
    );
    expect(long?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  });

  test("a list the catalog doesn't have is left out beside one it has", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    const response = await page.goto(`${socialList}&designation=level%2Fgone`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.locator(".designation-count")).toHaveText("8 courses");
  });

  test("a tag naming two areas opens both areas' courses, each a chip", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto(
      "/search?designation=breadth%2Fhumanities-or-social-science",
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Courses tagged Breadth: Humanities or Social Science",
    );
    // 7 tagged Humanities, 5 Social Science and 2 either one.
    await expect(page.locator(".designation-count")).toHaveText("14 courses");
    await page
      .getByRole("link", { name: "Remove filter Breadth: Humanities" })
      .click();
    await expect(page.locator(".designation-count")).toHaveText("7 courses");
  });

  test("a search naming a tag offers its list first", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto("/search?query=ethnic+studies");
    const tag = page.locator(".entity-matches a").first();
    await expect(tag).toHaveText(/Ethnic Studies\s*3 courses/);
    await tag.click();
    await expect(page).toHaveURL(
      "/search?designation=ethnic-st%2Fethnic-studies",
    );
    await expect(page.locator(".designation-count")).toHaveText("3 courses");
  });

  test("ticking tags in the filters and applying filters the list by them", async ({
    page,
    context,
    baseURL,
  }, info) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto("/search");
    if (info.project.name === "phone") {
      await page.getByRole("button", { name: /^Filters/ }).click();
    }
    const tags = page.locator(".catalog-tags");
    await tags.locator("summary", { hasText: "Core GenEd" }).click();
    await tags
      .getByRole("checkbox", { name: "Social & Behavioral Science" })
      .check({ force: true });
    await tags.locator("summary", { hasText: "Ethnic Studies" }).click();
    await tags
      .getByRole("checkbox", { name: "Ethnic Studies" })
      .check({ force: true });
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(
      /designation=core-gened%2Fsocial-and-behavioral-science/,
    );
    await expect(page).toHaveURL(/designation=ethnic-st%2Fethnic-studies/);
    const names = await page.locator(".designation-count").textContent();
    const count = Number(/^\d+/.exec(names ?? "")?.[0]);
    expect(count).toBeLessThan(8);
    await expect(page.locator(".course-card")).toHaveCount(count);
  });

  test("a search naming two tags offers the courses with both first", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto("/search?query=social+science+elementary");
    const both = page.locator(".entity-matches a").first();
    await expect(both).toHaveText(
      /Breadth: Social Science and Level: Elementary\s*\d+ courses?/,
    );
    const count = /(\d+) courses?/.exec((await both.textContent()) ?? "")?.[1];
    await both.click();
    await expect(page).toHaveURL(
      "/search?designation=breadth%2Fsocial-science&designation=level%2Felementary",
    );
    await expect(page.locator(".course-card")).toHaveCount(Number(count));
  });

  test("a tag is found by its Chinese name", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await context.addCookies([
      { name: "lang", value: "zh-CN", url: baseURL ?? "" },
    ]);
    await page.goto("/");
    await page.getByRole("combobox").fill("族裔研究");
    await page.getByRole("option").first().click();
    await expect(page).toHaveURL(
      "/search?designation=ethnic-st%2Fethnic-studies",
    );
  });

  test("a second tag from the search box joins the first", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto(`${socialList}&level=100`);
    const box = page.getByRole("combobox").first();
    await box.fill("ethnic studies");
    await page.getByRole("option", { name: "Ethnic Studies" }).first().click();
    await expect(page).toHaveURL(
      `/search?level=100&designation=${encodeURIComponent(socialScience)}&designation=ethnic-st%2Fethnic-studies`,
    );
  });

  test("with the flag off, the course page links nothing and search ignores the list", async ({
    page,
  }) => {
    test.skip(!isLab("catalog-tags"), "launched");
    await page.goto(psychology);
    await expect(page.locator("[data-catalog-tags]")).toHaveCount(0);
    await expect(page.locator(`a[href*="designation="]`)).toHaveCount(0);

    const response = await page.goto(socialList);
    expect(response?.status()).toBe(200);
    await expect(page.locator(".designation-heading")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(
      heading,
    );
    await expect(page.locator(".course-card")).toHaveCount(25);
    // The link says why it shows every course, and where to turn it on.
    await expect(
      page.locator("[data-lab-off]").getByRole("link"),
    ).toHaveAttribute("href", "/labs#flag-catalog-tags");
    await page.goto("/search?query=psych");
    await expect(page.locator("[data-lab-off]")).toHaveCount(0);
  });

  test("the search box suggests a list and opens it", async ({
    page,
    context,
    baseURL,
  }) => {
    await turnOnCatalogTags(context, baseURL);
    await page.goto("/");
    await page.getByRole("combobox").fill("gen ed social");
    const group = page.getByRole("group", {
      name: "Lists from the course catalog",
    });
    const option = group.getByRole("option", {
      name: "Core GenEd: Social & Behavioral Science 8 courses",
    });
    await expect(option).toBeVisible();
    // The words name the list outright, so it leads the suggestions.
    await expect(page.getByRole("option").first()).toHaveAccessibleName(
      "Core GenEd: Social & Behavioral Science 8 courses",
    );
    await option.click();
    await expect(page).toHaveURL(socialList);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  });

  test("without the flag, the search box suggests no lists", async ({
    page,
  }) => {
    test.skip(!isLab("catalog-tags"), "launched");
    const suggest = page.waitForResponse((response) =>
      response.url().includes("/suggest?"),
    );
    await page.goto("/");
    await page.getByRole("combobox").fill("gen ed social");
    const response = await suggest;
    expect(new URL(response.url()).searchParams.get("lists")).toBeNull();
    expect(
      ((await response.json()) as { designations: unknown[] }).designations,
    ).toEqual([]);
    await expect(
      page.getByRole("group", { name: "Lists from the course catalog" }),
    ).toHaveCount(0);
  });
});
