import { expect, test, type Page } from "@playwright/test";

export interface GoldenSpec {
  readonly name: string;
  readonly path: string;
  readonly selector?: string | ((projectName: string) => string);
  readonly prepare?: (page: Page, projectName: string) => Promise<void>;
  readonly projects?: readonly ("desktop" | "phone")[];
  /** The browser's language, such as `es`; English when left out. */
  readonly locale?: string;
}

/**
 * Registers light and dark visual regression checks for a component or page
 * across desktop and phone viewports, storing baselines in a colocated
 * `screenshots/` folder.
 */
export function defineGolden(spec: GoldenSpec): void {
  test.describe(`${spec.name} golden`, { tag: "@golden" }, () => {
    for (const scheme of ["light", "dark"] as const) {
      test.describe(scheme, () => {
        test.use({
          colorScheme: scheme,
          reducedMotion: "reduce",
          ...(spec.locale === undefined ? {} : { locale: spec.locale }),
        });

        test(spec.name, async ({ page }, info) => {
          if (
            spec.projects !== undefined &&
            !spec.projects.includes(info.project.name as "desktop" | "phone")
          ) {
            test.skip();
          }
          await page.goto(spec.path, { waitUntil: "networkidle" });
          await page.evaluate(() => document.fonts.ready);
          if (spec.prepare !== undefined) {
            await spec.prepare(page, info.project.name);
          }
          const file = `${spec.name}-${scheme}-${info.project.name}.png`;
          const selector =
            typeof spec.selector === "function"
              ? spec.selector(info.project.name)
              : spec.selector;
          if (selector === undefined) {
            await expect(page).toHaveScreenshot(file, {
              animations: "disabled",
            });
            return;
          }
          const target = page.locator(selector);
          await expect(target).toBeVisible();
          await expect(target).toHaveScreenshot(file, {
            animations: "disabled",
          });
        });
      });
    }
  });
}
