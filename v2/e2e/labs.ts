import { expect, type Page } from "@playwright/test";
import {
  flagRegistry,
  type FlagDefinition,
  type FlagName,
} from "../src/site/flags/flag-registry.ts";

// Widened, so this still compiles while the registry has no flag of a stage.
const flags: readonly FlagDefinition[] = flagRegistry;

/**
 * Whether a visitor has to turn this feature on at /labs. Tests of what the
 * site is without it skip once it is launched, so launching stays a change
 * to the registry alone.
 */
export function isLab(name: FlagName): boolean {
  return flags.some((flag) => flag.name === name && flag.stage.kind === "labs");
}

/** Turns a feature on at /labs, unless it is already on for everyone. */
export async function turnOn(page: Page, name: FlagName): Promise<void> {
  if (!isLab(name)) {
    return;
  }
  await page.goto("/labs");
  const row = page.locator(`[data-flag='${name}']`);
  await row.getByRole("button", { name: "Turn on" }).click();
  await expect(row).toHaveAttribute("data-flag-on", "");
}
