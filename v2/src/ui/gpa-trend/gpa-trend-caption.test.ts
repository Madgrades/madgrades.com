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
      fewGrades: undefined,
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
      fewGrades: undefined,
      campus: undefined,
    });
  });

  it("says the change may be partly chance when an end rests on under 100 grades", () => {
    const thin = {
      ...trend(2.5, 3, undefined),
      early: { firstYear: 1996, lastYear: 1999, gpa: 2.5, grades: 64 },
    };
    // Only the thin end is named.
    expect(gpaTrendCaption(thin).fewGrades).toBe(
      "The 1996 to 1999 average rests on only 64 grades, so the change may be partly chance.",
    );
    const bothThin = {
      ...thin,
      late: { firstYear: 2024, lastYear: 2026, gpa: 3, grades: 72 },
    };
    expect(gpaTrendCaption(bothThin).fewGrades).toBe(
      "The 1996 to 1999 and 2024 to 2026 averages rest on only 64 and 72 grades, so the change may be partly chance.",
    );
    const enough = {
      ...thin,
      early: { ...thin.early, grades: 100 },
    };
    expect(gpaTrendCaption(enough).fewGrades).toBeUndefined();
  });

  it("names a single year once", () => {
    const one = {
      ...trend(2.5, 3, undefined),
      late: { firstYear: 2026, lastYear: 2026, gpa: 3, grades: 900 },
    };
    expect(gpaTrendCaption(one).course).toContain("about 3.0 (2026).");
  });

  it("writes years without a thousands separator in every language", () => {
    const { course } = withLocale("es", () =>
      gpaTrendCaption(trend(2.712, 3.226, [0, 31])),
    );
    expect(course).toContain("1996");
    expect(course).toContain("2,7");
  });
});
