import { expect, test } from "@playwright/test";

test.describe("explore", { tag: "@journey:explore" }, () => {
  test("lists courses, sorts by a column and pages", async ({ page }) => {
    await page.goto("/explore/courses");
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(15);
    await page.getByRole("link", { name: /Avg\. GPA/ }).click();
    await expect(page).toHaveURL(/sort=gpa/);
    await expect(
      page.getByText("Some entries are omitted due to small class sizes."),
    ).toBeVisible();
    await expect(
      page.getByText(
        /^Totals count every term since Fall \d{4}, summers included\.$/,
      ),
    ).toBeVisible();
    await page.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL(/page=2/);
  });

  test("switches between courses, instructors and subjects", async ({
    page,
  }) => {
    for (const path of [
      "/explore",
      "/explore/instructors",
      "/explore/subjects",
    ]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("tbody tr").first()).toBeVisible();
    }
  });

  test("keeps the minimum filters from the URL", async ({ page }) => {
    await page.goto("/explore/courses?min_count_avg=200&min_gpa_total=40000");
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });

  test("loads a course when its link is pressed, not when hovered", async ({
    page,
  }) => {
    await page.goto("/explore/courses");
    const link = page.locator('tbody a[href^="/courses/"]').first();
    const href = await link.getAttribute("href");
    const loads: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith(href ?? "-")) {
        loads.push(request.headers()["sec-purpose"] ?? "click");
      }
    });
    await link.hover();
    await page.waitForTimeout(300);
    expect(loads).toEqual([]);
    await page.mouse.down();
    // Playwright's DevTools session turns prerendering off, so Chromium
    // falls back to the rule's prefetch.
    await expect.poll(() => loads).toEqual(["prefetch"]);
    await page.mouse.up();
    await expect(page).toHaveURL(new RegExp(`${href ?? "-"}$`));
  });

  test("on a phone the table starts on the first screen", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    for (const path of ["/explore/courses", "/explore/instructors"]) {
      await page.goto(path);
      const viewport = page.viewportSize()?.height ?? 0;
      const head = await page.locator(".explore-table thead").boundingBox();
      const second = await page.locator("tbody tr").nth(1).boundingBox();
      expect(head?.y ?? Infinity).toBeLessThan(viewport / 2);
      expect((second?.y ?? Infinity) + (second?.height ?? 0)).toBeLessThan(
        viewport,
      );
    }
  });

  test("on a phone the filters open in a sheet and chips drop them", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    await page.goto("/explore/courses?subjects=600");
    await expect(
      page.getByRole("button", { name: "Filters 1 filter on" }),
    ).toBeVisible();
    await page.getByRole("button", { name: /^Filters/ }).click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("link", { name: /^Avg\. GPA/ }).click();
    await expect(page).toHaveURL(/sort=gpa/);
    await expect(page).toHaveURL(/subjects=600/);
    await page.getByRole("link", { name: "Remove filter Mathematics" }).click();
    await expect(page).not.toHaveURL(/subjects/);
    await expect(page).toHaveURL(/sort=gpa/);
  });

  test("on a phone the tabs switch what is explored", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "phone", "phone layout only");
    await page.goto("/explore/courses");
    const tabs = page.getByRole("navigation", { name: "Explore by" });
    await tabs.getByRole("link", { name: "Instructor" }).click();
    await expect(page).toHaveURL(/\/explore\/instructor$/);
    await expect(
      tabs.getByRole("link", { name: "Instructor" }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("course rows show their grades' shape where the GPA was", async ({
    page,
  }) => {
    await page.goto("/explore/courses");
    const row = page.locator("tbody tr").first();
    await expect(
      row.getByRole("img", { name: /^Grade distribution: most common grade / }),
    ).toBeVisible();
    await expect(row.getByText(/students\/yr$/)).toBeVisible();
    await expect(row).not.toContainText("-level");
    // The GPA sort still works.
    await page
      .getByRole("link", { name: /Avg\. GPA/ })
      .first()
      .click();
    await expect(page).toHaveURL(/sort=gpa/);
  });

  test("instructor and subject rows show their grades' shape where the GPA was", async ({
    page,
  }) => {
    for (const path of [
      "/explore/instructor?min_gpa_total=0&min_count_avg=0",
      "/explore/subjects?min_gpa_total=0&min_count_avg=0",
    ]) {
      await page.goto(path);
      const row = page.locator("tbody tr.explore-row").first();
      await expect(
        row.getByRole("img", {
          name: /^Grade distribution: most common grade /,
        }),
      ).toBeVisible();
    }
  });

  test("clicking anywhere in an explore row opens its page", async ({
    page,
  }) => {
    await page.goto("/explore/courses");
    const firstRow = page.locator("tbody tr.explore-row").first();
    const href = await firstRow.locator("a.name").getAttribute("href");
    expect(href).toMatch(/\/courses\//);
    const box = await firstRow.locator("td").last().boundingBox();
    expect(box).not.toBeNull();
    if (box === null || href === null) {
      throw new Error("expected course link and trailing cell bounding box");
    }
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const escaped = href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    await expect(page).toHaveURL(new RegExp(`${escaped}$`));
  });
});
