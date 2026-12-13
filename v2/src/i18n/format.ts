/**
 * Number and list formatting for every page, through Intl in the request's locale.
 * Never format numbers by hand elsewhere. Islands run in the browser with
 * no request, so there it is English unless the island passes the page's
 * locale, as each function allows.
 */
import type { Locale } from "./locale.ts";

let localeSource: () => Locale = () => "en";

/** Lets the server's i18n module say which locale a request renders in. */
export function setLocaleSource(source: () => Locale): void {
  localeSource = source;
}

interface Formats {
  integer: Intl.NumberFormat;
  compact: Intl.NumberFormat;
  gpa: Intl.NumberFormat;
  shortGpa: Intl.NumberFormat;
  roughGpa: Intl.NumberFormat;
  tenths: Intl.NumberFormat;
  percent: Intl.NumberFormat;
  wholePercent: Intl.NumberFormat;
  uptime: Intl.NumberFormat;
  list: Intl.ListFormat;
  andList: Intl.ListFormat;
  orList: Intl.ListFormat;
  day: Intl.DateTimeFormat;
  campusDate: Intl.DateTimeFormat;
}

function formatsFor(locale: Locale): Formats {
  return {
    integer: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
    compact: new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumSignificantDigits: 3,
    }),
    gpa: new Intl.NumberFormat(locale, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }),
    shortGpa: new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    roughGpa: new Intl.NumberFormat(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    }),
    tenths: new Intl.NumberFormat(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
    percent: new Intl.NumberFormat(locale, {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
    wholePercent: new Intl.NumberFormat(locale, {
      style: "percent",
      maximumFractionDigits: 0,
    }),
    uptime: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
    list: new Intl.ListFormat(locale, { type: "unit", style: "short" }),
    andList: new Intl.ListFormat(locale, { type: "conjunction" }),
    orList: new Intl.ListFormat(locale, { type: "disjunction" }),
    // A plain calendar day is stored as midnight UTC, so it is read back in
    // UTC; any other zone shows the day before west of Greenwich.
    day: new Intl.DateTimeFormat(locale, {
      dateStyle: "long",
      timeZone: "UTC",
    }),
    // An instant is shown as the day it is on campus, not in UTC, which is
    // already tomorrow for Madison after 6 pm.
    campusDate: new Intl.DateTimeFormat(locale, {
      dateStyle: "long",
      timeZone: "America/Chicago",
    }),
  };
}

// Built on first use per locale and kept, since Intl formatters are slow to
// make and cheap to reuse.
const cache = new Map<Locale, Formats>();

function formats(locale: Locale = localeSource()): Formats {
  let found = cache.get(locale);
  if (found === undefined) {
    found = formatsFor(locale);
    cache.set(locale, found);
  }
  return found;
}

/** A count, such as `52,865`. */
export function formatCount(value: number, locale?: Locale): string {
  return formats(locale).integer.format(value);
}

/** A compact count for dense badges and bars, such as `405K` or `32.5K`. */
export function formatCompactCount(value: number, locale?: Locale): string {
  return value < 1000
    ? formats(locale).integer.format(value)
    : formats(locale).compact.format(value);
}

/** An average count rounded to a whole number, such as `317`. */
export function formatAverage(value: number, locale?: Locale): string {
  return formats(locale).integer.format(value);
}

/** A GPA in tables, such as `2.978`. */
export function formatGpa(value: number, locale?: Locale): string {
  return formats(locale).gpa.format(value);
}

/** A GPA in chart labels, such as `3.04`. */
export function formatShortGpa(value: number, locale?: Locale): string {
  return formats(locale).shortGpa.format(value);
}

/** A GPA already rounded for a sentence, such as `2.7` or `3.25`. */
export function formatRoughGpa(value: number, locale?: Locale): string {
  return formats(locale).roughGpa.format(value);
}

/**
 * A chart axis's tick labels: whole numbers, such as `0` to `4`, or all to
 * one decimal when any tick has one, such as `2.5`, `3.0`, `3.5`.
 */
export function formatAxisTicks(
  ticks: readonly number[],
  locale?: Locale,
): string[] {
  const format = ticks.some((tick) => !Number.isInteger(tick))
    ? formats(locale).tenths
    : formats(locale).integer;
  return ticks.map((tick) => format.format(tick));
}

/** A share of students, such as `27.4%`, from a fraction. */
export function formatPercent(fraction: number, locale?: Locale): string {
  return formats(locale).percent.format(fraction);
}

/** A whole percentage, such as `44%`, from a fraction. */
export function formatWholePercent(fraction: number, locale?: Locale): string {
  return formats(locale).wholePercent.format(fraction);
}

/** An uptime percentage as v1 showed it: `100` or `99.98`. */
export function formatUptime(percent: number): string {
  return formats().uptime.format(Math.min(100, percent));
}

/** Items listed without a conjunction, such as `E C E 252, MATH 252`. */
export function formatList(items: readonly string[]): string {
  return formats().list.format(items);
}

/** Items joined with "and", such as `MATH 221, 222, and 234`. */
export function formatAndList(items: readonly string[]): string {
  return formats().andList.format(items);
}

/** Items joined with "or", such as `COMP SCI 300 or 320`. */
export function formatOrList(items: readonly string[]): string {
  return formats().orList.format(items);
}

/**
 * An academic year such as "2025-26" as people write it, "2025–26", with
 * word joiners around the en dash so a line never breaks inside it.
 */
export function formatAcademicYear(academicYear: string): string {
  return academicYear.replace(/[-–]/, "\u2060–\u2060");
}

/**
 * A plain calendar day, `YYYY-MM-DD`, such as `December 10, 2026`: the same
 * day in every time zone, on the server and in the browser.
 */
export function formatDay(day: string): string {
  return formats().day.format(new Date(`${day}T00:00:00Z`));
}

/** The day an instant falls on in Madison, such as `December 10, 2026`. */
export function formatCampusDate(value: Date): string {
  return formats().campusDate.format(value);
}
