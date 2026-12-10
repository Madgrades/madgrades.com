/**
 * Number and list formatting for every page, through Intl in the request's locale.
 * Never format numbers by hand elsewhere. Islands run in the browser with
 * no request, so there it stays English, which writes numbers the same way.
 */
type FormatLocale = "en" | "es" | "zh-CN";

let localeSource: () => FormatLocale = () => "en";

/** Lets the server's i18n module say which locale a request renders in. */
export function setLocaleSource(source: () => FormatLocale): void {
  localeSource = source;
}

interface Formats {
  integer: Intl.NumberFormat;
  compact: Intl.NumberFormat;
  gpa: Intl.NumberFormat;
  shortGpa: Intl.NumberFormat;
  percent: Intl.NumberFormat;
  wholePercent: Intl.NumberFormat;
  uptime: Intl.NumberFormat;
  list: Intl.ListFormat;
  date: Intl.DateTimeFormat;
}

function formatsFor(locale: FormatLocale): Formats {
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
    date: new Intl.DateTimeFormat(locale, {
      dateStyle: "long",
      timeZone: "UTC",
    }),
  };
}

// Built on first use per locale and kept, since Intl formatters are slow to
// make and cheap to reuse.
const cache = new Map<FormatLocale, Formats>();

function formats(): Formats {
  const locale = localeSource();
  let found = cache.get(locale);
  if (found === undefined) {
    found = formatsFor(locale);
    cache.set(locale, found);
  }
  return found;
}

/** A count, such as `52,865`. */
export function formatCount(value: number): string {
  return formats().integer.format(value);
}

/** A compact count for dense badges and bars, such as `405K` or `32.5K`. */
export function formatCompactCount(value: number): string {
  return value < 1000
    ? formats().integer.format(value)
    : formats().compact.format(value);
}

/** An average count rounded to a whole number, such as `317`. */
export function formatAverage(value: number): string {
  return formats().integer.format(value);
}

/** A GPA in tables, such as `2.978`. */
export function formatGpa(value: number): string {
  return formats().gpa.format(value);
}

/** A GPA in chart labels, such as `3.04`. */
export function formatShortGpa(value: number): string {
  return formats().shortGpa.format(value);
}

/** A share of students, such as `27.4%`, from a fraction. */
export function formatPercent(fraction: number): string {
  return formats().percent.format(fraction);
}

/** A whole percentage, such as `44%`, from a fraction. */
export function formatWholePercent(fraction: number): string {
  return formats().wholePercent.format(fraction);
}

/** An uptime percentage as v1 showed it: `100` or `99.98`. */
export function formatUptime(percent: number): string {
  return formats().uptime.format(Math.min(100, percent));
}

/** Items listed without a conjunction, such as `E C E 252, MATH 252`. */
export function formatList(items: readonly string[]): string {
  return formats().list.format(items);
}

/** A calendar date in UTC, such as `December 10, 2026`. */
export function formatDate(value: Date): string {
  return formats().date.format(value);
}
