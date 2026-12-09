import { expect, test } from "@playwright/test";

const mcpUrl = "https://api.madgrades.com/mcp";

// A student finds the AI assistant page from the footer (the header has no
// AI link) and copies the link to paste into Claude or ChatGPT.
test.describe("ai assistants", { tag: "@journey:ai" }, () => {
  test("the footer links the page, and Copy puts the link on the clipboard", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "clipboard permissions");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/about");
    await expect(page.locator("header a[href='/ai']")).toHaveCount(0);
    await page
      .locator("footer")
      .getByRole("link", { name: /ChatGPT or Claude/ })
      .click();
    await expect(page).toHaveURL(/\/ai$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Ask your AI assistant about grades",
    );
    // Its name changes when clicked, so match both labels. Both faces stay
    // in the button so its size never changes; only the shown one names it.
    const copy = page.getByRole("button", { name: /^Cop(y|ied)$/ });
    const before = await copy.boundingBox();
    await copy.click();
    await expect(copy).toHaveAccessibleName("Copied");
    expect(await copy.boundingBox()).toEqual(before);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      mcpUrl,
    );
  });
});
