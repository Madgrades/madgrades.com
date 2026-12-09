import { expect, type Locator, type Page } from "@playwright/test";

/**
 * A hydrated picker (OptionSelect): the island's text box. Until the island
 * hydrates (`client:idle`) the picker is a native select with the same role
 * and name, and a click on that is lost when the island replaces it, so the
 * specs wait for the text box.
 */
export function picker(page: Page, name: string): Locator {
  // Hidden ones too: on a phone the course pickers wait in a closed sheet.
  return page
    .getByRole("combobox", { name, includeHidden: true })
    .and(page.locator("input"));
}

/**
 * On a phone, opens the course page's filter sheet if it is closed; its
 * button works once the page's script has run, so it is pressed until the
 * sheet shows.
 */
export async function openFilters(page: Page): Promise<void> {
  const button = page.getByRole("button", { name: /^Filters/ });
  if (!(await button.isVisible())) {
    return;
  }
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await expect(async () => {
    if (!(await sheet.isVisible())) {
      await button.click();
    }
    await expect(sheet).toBeVisible({ timeout: 1000 });
  }).toPass();
}

/** Opens `picker`'s list (on a phone, in the filter sheet) and types `label`. */
export async function filter(picker: Locator, label: string): Promise<void> {
  await picker.waitFor({ state: "attached" });
  if (!(await picker.isVisible())) {
    await openFilters(picker.page());
  }
  await picker.click();
  await expect(picker).toHaveAttribute("aria-expanded", "true");
  await picker.fill(label);
}

/** Picks `label` in `picker`, which submits its form. */
export async function pick(picker: Locator, label: string): Promise<void> {
  await filter(picker, label);
  await picker.press("Enter");
}
