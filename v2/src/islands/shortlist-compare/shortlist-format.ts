import { gpaEquationHtml } from "../../domain/grades/gpa-equation.ts";
import type { GpaMathBreakdown } from "../../domain/grades/gpa-math.ts";
import { formatCount, formatShortGpa } from "../../i18n/format.ts";
import type { Locale } from "../../i18n/locale.ts";

export function fillCount(template: string, count: string): string {
  return template.replace("{count}", count);
}

export function fillMax(template: string, max: number): string {
  return template.replace("{max}", String(max));
}

export function fillCourse(template: string, course: string): string {
  return template.replace("{course}", course);
}

export function fillScope(template: string, scope: string): string {
  return template.replace("{scope}", scope);
}

export function fillLevel(template: string, level: number): string {
  return template.replace("{level}", String(level));
}

/**
 * A shortlist footnote's GPA equation: the same MathML block as a page's
 * "Sources & calculation", described with `aria`'s `{terms}`, `{total}` and
 * `{gpa}`.
 */
export function footnoteEquationHtml(
  math: GpaMathBreakdown,
  locale: Locale,
  aria: string,
): string {
  return gpaEquationHtml(math, "block", {
    count: (value) => formatCount(value, locale),
    gpa: (value) => formatShortGpa(value, locale),
    label: (spoken) =>
      aria
        .replace("{terms}", spoken.terms)
        .replace("{total}", spoken.total)
        .replace("{gpa}", spoken.gpa),
  });
}

export function copyText(text: string): Promise<boolean> {
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (clipboard === undefined || typeof clipboard.writeText !== "function") {
    return Promise.resolve(false);
  }
  return clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}
