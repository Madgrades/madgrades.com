import { describe, expect, it } from "vitest";
import type { CourseTrend, GpaLine } from "../../domain/course/gpa-trend.ts";
import { termFromCode, type Term } from "../../domain/terms/term.ts";
import { withLocale } from "../../i18n/i18n.ts";
import { gpaTrendCaption } from "./gpa-trend-caption.ts";

const term = (code: number): Term => {
  const found = termFromCode(code);
  if (found === undefined) {
    throw new Error(`bad code ${String(code)}`);
  }
  return found;
};
const line = (start: number, end: number): GpaLine => ({
  first: term(972),
  last: term(1264),
  start,
  end,
  fit: 0.7,
});
const trend = (
  start: number,
  end: number,
  campusChange: number | undefined,
): CourseTrend => ({ line: line(start, end), campusChange });

describe("gpaTrendCaption", () => {
  it("says the rise with the first and last years and the campus change", () => {
    expect(gpaTrendCaption(trend(2.712, 3.226, 0.31))).toEqual([
      "GPA rose from about 2.7 to 3.25 between 1996 and 2026.",
      "Across all UW courses it rose about 0.3 in that time.",
    ]);
  });

  it("says a fall, and a campus fall", () => {
    expect(gpaTrendCaption(trend(3.4, 3.1, -0.12))).toEqual([
      "GPA fell from about 3.4 to 3.1 between 1996 and 2026.",
      "Across all UW courses it fell about 0.1 in that time.",
    ]);
  });

  it("says campus stayed about the same when it moved under 0.025", () => {
    expect(gpaTrendCaption(trend(2.5, 3, 0.02))[1]).toBe(
      "Across all UW courses it stayed about the same in that time.",
    );
  });

  it("leaves out the campus sentence without campus grades", () => {
    expect(gpaTrendCaption(trend(2.5, 3, undefined))).toEqual([
      "GPA rose from about 2.5 to 3.0 between 1996 and 2026.",
    ]);
  });

  it("writes years without a thousands separator in every language", () => {
    const [sentence] = withLocale("es", () =>
      gpaTrendCaption(trend(2.712, 3.226, 0.31)),
    );
    expect(sentence).toContain("1996");
    expect(sentence).toContain("2,7");
  });
});
