import { describe, expect, it } from "vitest";
import type { CourseTrend } from "../../domain/course/gpa-trend.ts";
import type { GradeCounts } from "../../domain/grades/grades.ts";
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
/** 100 grades with `a` A's and the rest B's: GPA 3 + a / 100. */
const counts = (a: number): GradeCounts => ({
  A: a,
  AB: 0,
  B: 100 - a,
  BC: 0,
  C: 0,
  D: 0,
  F: 0,
});
const campusPeriod = (firstYear: number, lastYear: number, a: number) => ({
  firstYear,
  lastYear,
  terms: [term((firstYear - 1899) * 10 + 2)],
  counts: counts(a),
});
const trend = (
  early: number,
  late: number,
  campus: readonly [number, number] | undefined,
): CourseTrend => ({
  // The line's ends are well past the data's averages: the caption must
  // read the averages.
  line: { first: term(972), last: term(1264), start: 2.1, end: 3.9, fit: 0.7 },
  early: { firstYear: 1996, lastYear: 1998, gpa: early, grades: 900 },
  late: { firstYear: 2024, lastYear: 2026, gpa: late, grades: 900 },
  campus:
    campus === undefined
      ? undefined
      : {
          early: campusPeriod(1996, 1998, campus[0]),
          late: campusPeriod(2024, 2026, campus[1]),
        },
});

describe("gpaTrendCaption", () => {
  it("reads the first and last 3 years' averages, not the line's ends", () => {
    expect(gpaTrendCaption(trend(2.712, 3.226, [0, 31]))).toEqual({
      course:
        "Average GPA went from about 2.7 (1996 to 1998) to about 3.25 (2024 to 2026).",
      campus: "Across all UW courses it rose about 0.3 in that time.",
    });
  });

  it("says a campus fall", () => {
    expect(gpaTrendCaption(trend(3.4, 3.1, [40, 28])).campus).toBe(
      "Across all UW courses it fell about 0.1 in that time.",
    );
  });

  it("says campus stayed about the same when it moved under 0.025", () => {
    expect(gpaTrendCaption(trend(2.5, 3, [10, 12])).campus).toBe(
      "Across all UW courses it stayed about the same in that time.",
    );
  });

  it("leaves out the campus sentence without campus grades", () => {
    expect(gpaTrendCaption(trend(2.5, 3, undefined))).toEqual({
      course:
        "Average GPA went from about 2.5 (1996 to 1998) to about 3.0 (2024 to 2026).",
      campus: undefined,
    });
  });

  it("names a single year once", () => {
    const one = {
      ...trend(2.5, 3, undefined),
      late: { firstYear: 2026, lastYear: 2026, gpa: 3, grades: 900 },
    };
    expect(gpaTrendCaption(one).course).toContain("about 3.0 (2026).");
  });

  it("says an end rests on under 30 grades, and only that end", () => {
    const thin = {
      ...trend(3.8, 3.4, undefined),
      early: { firstYear: 1999, lastYear: 2004, gpa: 3.8, grades: 29 },
      late: { firstYear: 2024, lastYear: 2026, gpa: 3.4, grades: 30 },
    };
    expect(gpaTrendCaption(thin).course).toBe(
      "Average GPA went from about 3.8 (1999 to 2004, only 29 grades) to about 3.4 (2024 to 2026).",
    );
  });

  it("writes years without a thousands separator in every language", () => {
    const { course } = withLocale("es", () =>
      gpaTrendCaption(trend(2.712, 3.226, [0, 31])),
    );
    expect(course).toContain("1996");
    expect(course).toContain("2,7");
  });
});
