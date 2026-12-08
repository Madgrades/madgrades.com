/**
 * Number formatting for every page, through Intl so a locale change follows.
 * Never format numbers by hand elsewhere.
 */
const locale = "en-US";

const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
const gpa = new Intl.NumberFormat(locale, {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});
const shortGpa = new Intl.NumberFormat(locale, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percent = new Intl.NumberFormat(locale, {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** A count, such as `52,865`. */
export function formatCount(value: number): string {
  return integer.format(value);
}

/** An average count, such as `316.6`. */
export function formatAverage(value: number): string {
  return oneDecimal.format(value);
}

/** A GPA in tables, such as `2.978`. */
export function formatGpa(value: number): string {
  return gpa.format(value);
}

/** A GPA in chart labels, such as `3.04`. */
export function formatShortGpa(value: number): string {
  return shortGpa.format(value);
}

/** A share of students, such as `27.4%`, from a fraction. */
export function formatPercent(fraction: number): string {
  return percent.format(fraction);
}

const uptime = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });

/** An uptime percentage as v1 showed it: `100` or `99.98`. */
export function formatUptime(percent: number): string {
  return uptime.format(Math.min(100, percent));
}
