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
    .getByRole("combobox", { name, exact: true, includeHidden: true })
    .and(page.locator("input"));
}

/**
 * On a phone, opens the course/search filter sheet if it is closed; prefers the
 * dedicated field trigger when present (`[data-focus-picker]`) so single-tap
 * pickers open directly to that field.
 */
export async function openFilters(
  page: Page,
  focus?: "instructor" | "semester",
): Promise<void> {
  const trigger =
    focus !== undefined
      ? page.locator(`[data-focus-picker="${focus}"]`).first()
      : page.locator("[data-opens-sheet]").first();
  const button =
    (await trigger.count()) > 0
      ? trigger
      : page.locator("[data-opens-sheet]").first();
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
    const aria = await picker.getAttribute("aria-label");
    const focus =
      aria === "Instructor"
        ? "instructor"
        : aria === "Semesters"
          ? "semester"
          : undefined;
    await openFilters(picker.page(), focus);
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
