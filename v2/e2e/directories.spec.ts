import { expect, test } from "@playwright/test";

test.describe(
  "directories live filter",
  { tag: "@journey:directories" },
  () => {
    test("typing on /subjects filters immediately with zero network requests", async ({
      page,
    }) => {
      await page.goto("/subjects");
      await page.waitForLoadState("networkidle");
      const input = page.locator("#subject-search");
      await expect(input).toBeVisible();

      const requests: string[] = [];
      page.on("request", (req) => {
        const url = req.url();
        if (!new URL(url).pathname.startsWith("/_astro/")) {
          requests.push(url);
        }
      });

      await input.fill("computer sciences");
      await expect(page).toHaveURL(/\/subjects\?q=computer\+sciences$/);
      await expect(
        page.locator(".subjects-directory .directory-row:visible"),
      ).toHaveCount(1);
      await expect(
        page.locator(".subjects-directory .directory-row:visible").first(),
      ).toContainText("Computer Sciences");
      await expect(page.locator("[data-subjects-count]")).toContainText(
        "1 matching subject",
      );
      expect(requests).toEqual([]);

      await input.fill("zzzz-no-such-subject");
      await expect(
        page.locator(".subjects-directory .directory-row:visible"),
      ).toHaveCount(0);
      await expect(page.locator("[data-subjects-empty]")).toBeVisible();
      expect(requests).toEqual([]);

      await page.locator("[data-subjects-clear]").click();
      await expect(page).toHaveURL(/\/subjects$/);
      await expect(input).toBeFocused();
      await expect(page.locator("[data-subjects-empty]")).toBeHidden();
      const restored = await page
        .locator(".subjects-directory .directory-row:visible")
        .count();
      expect(restored).toBeGreaterThan(5);
    });

    test("typing on /instructors debounces and replaces results in place without losing focus", async ({
      page,
    }) => {
      await page.goto("/instructors");
      const input = page.locator("#instructor-search");
      await expect(input).toBeVisible();

      // Mark the window object so a full page reload would wipe the marker.
      await page.evaluate(() => {
        (window as unknown as { __sameDoc?: boolean }).__sameDoc = true;
      });

      await input.focus();
      await input.fill("renault");

      await expect(page).toHaveURL(/\/instructors\?query=renault$/);
      await expect(page.locator("[data-instructors-results]")).toContainText(
        "MARC RENAULT",
      );
      await expect(input).toBeFocused();
      const sameDoc = await page.evaluate(
        () => (window as unknown as { __sameDoc?: boolean }).__sameDoc === true,
      );
      expect(sameDoc).toBe(true);

      await page.locator("[data-instructors-clear]").click();
      await expect(page).toHaveURL(/\/instructors$/);
      await expect(input).toHaveValue("");
      await expect(input).toBeFocused();
    });

    test("/subjects and /instructors have no horizontal overflow", async ({
      page,
    }) => {
      for (const path of ["/subjects", "/instructors"]) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${path} overflow`).toBeLessThanOrEqual(0);
      }
    });

    test("phone directory filter stays full-width without shifting and /subjects drops A to Z from count", async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "phone", "phone widths only");

      await page.goto("/instructors");
      const heading = page.getByRole("heading", { level: 1 });
      const input = page.locator("#instructor-search");
      await expect(heading).toBeVisible();
      await expect(input).toBeVisible();
      await expect(
        page.locator(".instructors-directory button.button-primary"),
      ).toHaveCount(0);

      const headBox = await heading.boundingBox();
      const beforeBox = await input.boundingBox();
      expect(headBox).not.toBeNull();
      expect(beforeBox).not.toBeNull();
      if (headBox !== null && beforeBox !== null) {
        expect(beforeBox.y).toBeGreaterThanOrEqual(headBox.y + headBox.height - 2);
      }

      await input.fill("renault");
      await expect(page.locator("[data-instructors-clear]")).toBeVisible();
      const afterBox = await input.boundingBox();
      expect(afterBox).not.toBeNull();
      if (beforeBox !== null && afterBox !== null) {
        expect(Math.abs(afterBox.width - beforeBox.width)).toBeLessThanOrEqual(1);
      }

      await page.goto("/subjects");
      const countText = await page
        .locator("[data-subjects-count]")
        .textContent();
      expect(countText?.trim()).toMatch(/^\d+ subjects?$/);
      expect(countText).not.toContain("A to Z");
    });
  },
);

test.describe(
  "directories no-JS fallback",
  { tag: "@journey:directories" },
  () => {
    test.use({ javaScriptEnabled: false });

    test("/subjects filters server-side when ?q= is submitted", async ({
      page,
    }) => {
      await page.goto("/subjects?q=computer+sciences");
      await expect(
        page.locator(".subjects-directory .directory-row:visible"),
      ).toHaveCount(1);
      await expect(
        page.locator(".subjects-directory .directory-row:visible").first(),
      ).toContainText("Computer Sciences");
    });
  },
);
