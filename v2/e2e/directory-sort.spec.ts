import { expect, test, type Page } from "@playwright/test";

/** A directory row as a visitor reads it. */
interface Row {
  readonly name: string;
  /** A to F grades, from the count's title, such as "6,001 grades". */
  readonly graded: number;
  /** Courses, from the note, such as "12 courses · last taught Fall 2025". */
  readonly courses: number;
  /** The last term as a sortable number: the year, plus 0.5 for fall. */
  readonly lastTerm: number;
}

const seasonOrder: Readonly<Record<string, number>> = {
  Spring: 0.1,
  Summer: 0.3,
  Fall: 0.5,
};

async function rows(page: Page, list: string): Promise<Row[]> {
  const raw = await page.locator(`${list} .directory-row`).evaluateAll((els) =>
    els.map((el) => ({
      name: el.querySelector(".name")?.textContent ?? "",
      count: el.querySelector(".count")?.getAttribute("title") ?? "",
      note: el.querySelector(".note")?.textContent ?? "",
    })),
  );
  return raw.map(({ name, count, note }) => {
    const term = /last taught (Spring|Summer|Fall) (\d{4})/.exec(note);
    return {
      name: name.trim(),
      graded: Number(count.replace(/[^\d]/g, "") || "0"),
      courses: Number(/^(\d+) course/.exec(note)?.[1] ?? "0"),
      lastTerm:
        term === null
          ? -1
          : Number(term[2]) + (seasonOrder[term[1] ?? ""] ?? 0),
    };
  });
}

function expectLargestFirst(values: readonly number[], what: string): void {
  expect(values.length, what).toBeGreaterThan(1);
  for (let i = 1; i < values.length; i++) {
    expect(
      values[i - 1] ?? 0,
      `${what} at ${String(i)}`,
    ).toBeGreaterThanOrEqual(values[i] ?? 0);
  }
}

const directories = [
  { path: "/subjects", list: ".subjects-directory", defaultSort: "name" },
  {
    path: "/instructors",
    list: ".instructors-directory",
    defaultSort: "students",
  },
] as const;

test.describe("sorting the directories", { tag: "@journey:explore" }, () => {
  for (const { path, list } of directories) {
    test(`${path}?sort=name lists A to Z`, async ({ page }) => {
      await page.goto(`${path}?sort=name`);
      const names = (await rows(page, list)).map((r) => r.name.toLowerCase());
      expect(names.length).toBeGreaterThan(1);
      expect(names).toEqual(
        [...names].sort((a, b) => a.localeCompare(b, "en")),
      );
    });

    test(`${path}?sort=students lists the most students graded first`, async ({
      page,
    }) => {
      await page.goto(`${path}?sort=students`);
      expectLargestFirst(
        (await rows(page, list)).map((r) => r.graded),
        "grades",
      );
      await expect(page.locator(`${list} .note`).first()).toBeVisible();
    });

    test(`${path}?sort=courses lists the most courses first`, async ({
      page,
    }) => {
      await page.goto(`${path}?sort=courses`);
      expectLargestFirst(
        (await rows(page, list)).map((r) => r.courses),
        "courses",
      );
    });

    test(`${path}?sort=recent lists the most recently taught first`, async ({
      page,
    }) => {
      await page.goto(`${path}?sort=recent`);
      expectLargestFirst(
        (await rows(page, list)).map((r) => r.lastTerm),
        "last term",
      );
    });

    test(`${path} sorts from the dropdown and shows no GPA`, async ({
      page,
    }) => {
      await page.goto(path);
      const select = page.getByLabel("Sort by");
      await expect(select).toBeVisible();
      await expect(select.locator("option")).toHaveText([
        "Name, A to Z",
        "Most students graded",
        "Most courses",
        "Taught most recently",
      ]);
      await select.selectOption({ label: "Most courses" });
      await expect(page).toHaveURL(new RegExp(`${path}\\?sort=courses$`));
      await expect(page.locator(list)).not.toContainText(/\b[0-4]\.\d\d\b/);
      await expect(page.locator(list)).not.toContainText(/GPA/);
    });

    test(`${path} puts the sort and the first rows above the fold on a phone`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "phone", "phone layout");
      await page.goto(`${path}?sort=courses`);
      const viewport = page.viewportSize()?.height ?? 0;
      const sort = await page.getByLabel("Sort by").boundingBox();
      const first = await page
        .locator(`${list} .directory-row`)
        .nth(2)
        .boundingBox();
      expect(sort).not.toBeNull();
      expect(first).not.toBeNull();
      expect((first?.y ?? 0) + (first?.height ?? 0)).toBeLessThan(viewport);
      expect(sort?.y ?? 0).toBeLessThan(first?.y ?? 0);
    });
  }

  test("/subjects in another sort is one list without letters, and filters", async ({
    page,
  }) => {
    await page.goto("/subjects?sort=courses");
    await expect(page.locator(".subjects-directory .group-letter")).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("navigation", { name: "Jump to letter" }),
    ).toHaveCount(0);
    await page.getByRole("searchbox", { name: "Filter subjects" }).fill("comp");
    await expect(page).toHaveURL(/\/subjects\?sort=courses&q=comp$/);
    await expect(
      page.locator(".subjects-directory .directory-row:visible", {
        hasText: "Computer Sciences",
      }),
    ).toBeVisible();
  });

  test("/subjects waits for Enter before a keyboard choice applies", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "keyboard");
    await page.goto("/subjects");
    const select = page.getByLabel("Sort by");
    await select.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(select).toHaveValue("courses");
    await expect(page).toHaveURL(/\/subjects$/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/subjects\?sort=courses$/);
  });

  test("/instructors keeps the sort on the next page", async ({ page }) => {
    await page.goto("/instructors?sort=name");
    const next = page.locator(".pagination a", { hasText: "2" }).first();
    test.skip((await next.count()) === 0, "one page of instructors");
    await next.click();
    await expect(page).toHaveURL(/\/instructors\?sort=name&page=2$/);
    await expect(page.getByLabel("Sort by")).toHaveValue("name");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("/subjects sorts with the dropdown's button", async ({ page }) => {
      await page.goto("/subjects");
      await page.getByLabel("Sort by").selectOption({ label: "Most courses" });
      await page.getByRole("button", { name: "Sort", exact: true }).click();
      await expect(page).toHaveURL(/\/subjects\?sort=courses$/);
      await expect(page.getByLabel("Sort by")).toHaveValue("courses");
    });
  });
});
