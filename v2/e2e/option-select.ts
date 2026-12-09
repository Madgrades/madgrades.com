import { expect, type Locator, type Page } from "@playwright/test";

/**
 * A hydrated picker (OptionSelect): the island's text box. Until the island
 * hydrates (`client:idle`) the picker is a native select with the same role
 * and name, and a click on that is lost when the island replaces it, so the
 * specs wait for the text box.
 */
export function picker(page: Page, name: string): Locator {
  return page.getByRole("combobox", { name }).and(page.locator("input"));
}

/** Opens `picker`'s list and types `label` to filter it. */
export async function filter(picker: Locator, label: string): Promise<void> {
  await picker.click();
  await expect(picker).toHaveAttribute("aria-expanded", "true");
  await picker.fill(label);
}

/** Picks `label` in `picker`, which submits its form. */
export async function pick(picker: Locator, label: string): Promise<void> {
  await filter(picker, label);
  await picker.press("Enter");
}
