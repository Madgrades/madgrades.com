import { expect, test, type Page } from "@playwright/test";

// Chrome on Android shows saved passwords, addresses and cards over any
// text field that is not type="search" (ManualFillingControllerImpl in
// Chromium), and ignores autocomplete="off" for them. So every field a
// visitor types a search or lookup into is type="search" and still says
// autocomplete="off", which keeps typed history out.

const algorithmsUrl = "/courses/gxsj/introduction-to-algorithms";

/** Every field on the page a visitor can type into, with its attributes. */
function textFields(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("input")]
      .filter(
        (input) =>
          !["hidden", "checkbox", "radio", "submit", "button"].includes(
            input.type,
          ),
      )
      .map((input) => ({
        field: input.id || input.className,
        type: input.getAttribute("type"),
        autocomplete: input.getAttribute("autocomplete"),
      })),
  );
}

async function expectSearchFields(page: Page, least: number): Promise<void> {
  // Most fields are in the server's markup, but the shortlist adds its
  // course picker only once its island has read the saved list.
  await expect
    .poll(async () => (await textFields(page)).length)
    .toBeGreaterThanOrEqual(least);
  const fields = await textFields(page);
  for (const field of fields) {
    expect(field, field.field).toMatchObject({
      type: "search",
      autocomplete: "off",
    });
  }
}

test.describe("search and lookup fields", { tag: "@journey:search" }, () => {
  for (const [path, least] of [
    ["/", 1],
    ["/search?query=algorithms&subjects=266", 3],
    [algorithmsUrl, 2],
    ["/shortlist", 2],
    ["/subjects", 2],
    ["/instructors", 2],
  ] as const) {
    test(`${path} has only search fields`, async ({ page }) => {
      await page.goto(path);
      await expectSearchFields(page, least);
    });
  }

  test("the compare picker is a search field once open", async ({ page }) => {
    await page.goto(algorithmsUrl);
    await expect(
      page.locator("dialog#compare-picker[data-ready]"),
    ).toBeAttached();
    await page
      .getByRole("link", { name: "Compare with another course" })
      .click();
    const box = page
      .getByRole("dialog", { name: "Compare with COMP SCI 577" })
      .getByRole("combobox");
    await expect(box).toHaveAttribute("type", "search");
    await expect(box).toHaveAttribute("autocomplete", "off");
    await expectSearchFields(page, 3);
  });
});
