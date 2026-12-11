import { gpaEquationHtml } from "../../domain/grades/gpa-equation.ts";
import type { GpaMathBreakdown } from "../../domain/grades/gpa-math.ts";

/** Locale-aware number, GPA and percentage formatting for ShortlistCompare. */
export function formatNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatCompact(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumSignificantDigits: 3,
  }).format(value);
}

export function formatGpa(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatWholePct(locale: string, share: number): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(share);
}

export function formatPct(locale: string, share: number): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(share);
}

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
  locale: string,
  aria: string,
): string {
  return gpaEquationHtml(math, "block", {
    count: (value) => formatNumber(locale, value),
    gpa: (value) => formatGpa(locale, value),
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
