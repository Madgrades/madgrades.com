import { expect, test, type Page } from "@playwright/test";
import { checkCookies } from "../scripts/check-identity.ts";

const corner = "a[data-page-corner]";
const peel = "dialog[data-peel]";
const dot = "[data-page-corner-dot]";

async function seenEntry(page: Page): Promise<string | null> {
  return page.evaluate(() =>
    localStorage.getItem("madgrades.whatsNew.seen.v1"),
  );
}

test.describe("what's new", { tag: "@journey:whats-new" }, () => {
  test("the page lists updates newest first and works as a plain link", async ({
    page,
  }) => {
    await page.goto("/about");
    await page.locator("footer.site-footer a[href='/whats-new']").click();
    await expect(page).toHaveURL(/\/whats-new$/);
    await expect(page.locator("h1")).toHaveText("What's new");
    const entries = page.locator("li.entry");
    await expect(entries.first().locator("h2")).toBeVisible();
    await expect(page.locator("#new-madgrades h2")).toHaveText(
      "Meet the new Madgrades",
    );
    await expect(page.locator(".entries a[href^='#']")).toHaveCount(0);
  });

  test("links to the old entries' anchors still land on their highlights", async ({
    page,
  }) => {
    await page.goto("/whats-new#gpa-math");
    await expect(page.locator("#gpa-math h3")).toBeInViewport();
    await expect(page.locator("#gpa-math img:visible")).toHaveCount(1);
  });

  test("the corner opens the peel and Escape, the close button and Back close it", async ({
    page,
  }) => {
    await page.goto("/search?query=calculus");
    const link = page.locator(corner);
    await expect(link).toBeVisible();
    await expect(page.locator(peel)).toBeHidden();

    await link.click();
    const dialog = page.locator(peel);
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "What's new" }),
    ).toBeVisible();
    await expect(link).toHaveAttribute("aria-expanded", "true");
    await expect(dialog.locator("a[href='/whats-new']")).toBeVisible();
    await expect(page).toHaveURL(/\/search\?query=calculus$/);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(link).toBeFocused();
    await expect(link).toHaveAttribute("aria-expanded", "false");

    // Keyboard: Enter on the focused corner opens it again.
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await dialog.locator("[data-closes-sheet]").click();
    await expect(dialog).toBeHidden();

    // One Back closes the peel and stays on the page.
    await link.click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/search\?query=calculus$/);
  });

  test("the dot shows for an unseen update and clears after viewing", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator(dot)).toBeVisible();
    await expect(page.locator(corner)).toHaveAttribute(
      "aria-label",
      "What's new, with updates you haven't seen",
    );
    expect(await seenEntry(page)).toBeNull();

    await page.locator(corner).click();
    await expect(page.locator(peel)).toBeVisible();
    await expect(page.locator(dot)).toBeHidden();
    const latest = await page.locator(corner).getAttribute("data-latest");
    expect(await seenEntry(page)).toBe(latest);

    await page.keyboard.press("Escape");
    await page.reload();
    await expect(page.locator(dot)).toBeHidden();
    await expect(page.locator(corner)).toHaveAttribute(
      "aria-label",
      "What's new",
    );
  });

  test("visiting the page clears the dot too", async ({ page }) => {
    await page.goto("/whats-new");
    await page.goto("/");
    await expect(page.locator(dot)).toBeHidden();
  });

  test.describe("on a browser's first visit", () => {
    // Runs against a deployed site have seen the welcome
    // (playwright.config.ts); this browser keeps only the check cookie.
    test.use({
      storageState: {
        cookies: checkCookies(process.env.BASE_URL ?? "http://localhost:4321"),
        origins: [],
      },
    });

    test("the beta welcome opens once on the first visit only", async ({
      page,
    }) => {
      await page.goto("/courses/gxsj?beta=1");
      const dialog = page.locator(peel);
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByRole("heading", { name: "Welcome to the new Madgrades" }),
      ).toBeVisible();
      await expect(dialog.locator(".peel-highlights li")).toHaveCount(4);

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();

      await page.goto("/?beta=1");
      await expect(page.locator("[data-beta-banner]")).toBeVisible();
      await expect(dialog).toBeHidden();

      // Opened by hand afterwards, it shows the latest updates, not the welcome.
      await page.locator(corner).click();
      await expect(
        dialog.getByRole("heading", { name: "What's new" }),
      ).toBeVisible();
    });
  });

  test("nothing opens by itself off the beta site", async ({
    page,
    baseURL,
  }) => {
    test.skip(
      new URL(baseURL ?? "http://localhost").hostname === "beta.madgrades.com",
      "the beta is the one site where the welcome opens",
    );
    for (const path of ["/", "/courses/gxsj", "/whats-new"]) {
      await page.goto(path);
      await expect(page.locator(corner)).toBeVisible();
      await expect(page.locator(peel)).toBeHidden();
      await expect(page.locator(`${peel}[data-welcome]`)).toHaveCount(0);
    }
    expect(
      await page.evaluate(() =>
        localStorage.getItem("madgrades.betaWelcome.v1"),
      ),
    ).toBeNull();
  });

  test("the corner stays clear of the header's controls", async ({ page }) => {
    await page.goto("/");
    const box = await page.locator(corner).boundingBox();
    expect(box).not.toBeNull();
    for (const control of await page
      .locator(
        "header.site-header .bar a:visible, header.site-header .bar button:visible, header.site-header .bar summary:visible",
      )
      .all()) {
      const other = await control.boundingBox();
      if (box === null || other === null) {
        continue;
      }
      const overlaps =
        box.x < other.x + other.width &&
        other.x < box.x + box.width &&
        box.y < other.y + other.height &&
        other.y < box.y + box.height;
      expect(overlaps).toBe(false);
    }
  });
});
