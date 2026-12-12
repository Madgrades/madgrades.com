import { describe, expect, it } from "vitest";
import { termFromCode, type Term } from "../terms/term.ts";
import {
  courseTrendLine,
  fitGpaLine,
  gpaTrendRule,
  gradedTermCodesBetween,
  isPandemicTerm,
  roundToTwentieth,
  termTime,
  trendPoints,
  type TrendPoint,
} from "./gpa-trend.ts";

const term = (code: number): Term => {
  const found = termFromCode(code);
  if (found === undefined) {
    throw new Error(`bad code ${String(code)}`);
  }
  return found;
};

/** Fall and spring terms from Fall 2000 on, `count` of them. */
const terms = (count: number): Term[] =>
  Array.from({ length: count }, (_, i) =>
    term(1012 + Math.floor(i / 2) * 10 + (i % 2) * 2),
  );

/** A course whose GPA moves `perYear` a year from `from`, plus `wobble`. */
const course = (
  count: number,
  perYear: number,
  wobble: (i: number) => number = () => 0,
  from = 2.8,
): TrendPoint[] =>
  terms(count).map((t, i) => ({
    term: t,
    gpa: from + perYear * (termTime(t) - 2000.75) + wobble(i),
    students: 100,
  }));

describe("termTime", () => {
  it("puts spring before fall in the same year", () => {
    expect(termTime(term(1252))).toBe(2024.75);
    expect(termTime(term(1254))).toBe(2025.25);
  });
});

describe("fitGpaLine", () => {
  it("reads a perfect line's ends and fit", () => {
    const line = fitGpaLine(course(20, 0.05));
    expect(line?.start).toBeCloseTo(2.8);
    expect(line?.end).toBeCloseTo(2.8 + 0.05 * 9.5);
    expect(line?.fit).toBeCloseTo(1);
  });

  it("weights terms by students graded", () => {
    const points: TrendPoint[] = [
      { term: term(1012), gpa: 2, students: 1 },
      { term: term(1014), gpa: 3, students: 1000 },
      { term: term(1022), gpa: 3, students: 1000 },
    ];
    const line = fitGpaLine(points);
    expect(line?.end).toBeCloseTo(3, 2);
  });

  it("has no line for a flat course or a single term", () => {
    expect(fitGpaLine(course(10, 0))).toBeUndefined();
    expect(fitGpaLine(course(1, 0.1))).toBeUndefined();
    expect(fitGpaLine([])).toBeUndefined();
  });
});

describe("courseTrendLine", () => {
  it("draws a steady rise over enough terms and years", () => {
    const line = courseTrendLine(course(16, 0.04));
    expect(line?.first.label).toBe("Fall 2000");
    expect(line?.last.label).toBe("Spring 2008");
  });

  it("draws a steady fall too", () => {
    const line = courseTrendLine(course(16, -0.04));
    expect(line).toBeDefined();
    expect((line?.end ?? 0) < (line?.start ?? 0)).toBe(true);
  });

  it(`needs ${String(gpaTrendRule.minTerms)} terms`, () => {
    // 7 terms a year apart: years enough, terms not.
    const sparse = course(14, 0.05).filter((_, i) => i % 2 === 0);
    expect(sparse).toHaveLength(7);
    expect(courseTrendLine(sparse)).toBeUndefined();
    expect(
      courseTrendLine(course(16, 0.05).filter((_, i) => i % 2 === 0)),
    ).toBeDefined();
  });

  it(`needs ${String(gpaTrendRule.minYears)} years`, () => {
    // 12 terms, Fall 2000 to Spring 2006: six years. 11 terms end in Fall 2005.
    expect(courseTrendLine(course(12, 0.05))).toBeDefined();
    expect(courseTrendLine(course(11, 0.05))).toBeUndefined();
  });

  it(`needs a change of at least ${String(gpaTrendRule.minChange)}`, () => {
    // 16 terms span 7.5 years: 0.019/yr is 0.14, 0.021/yr is 0.16.
    expect(courseTrendLine(course(16, 0.019))).toBeUndefined();
    expect(courseTrendLine(course(16, 0.021))).toBeDefined();
  });

  it(`needs an R² of at least ${String(gpaTrendRule.minFit)}`, () => {
    const zigzag = (size: number) => (i: number) =>
      i % 2 === 0 ? size : -size;
    const clean = courseTrendLine(course(16, 0.04, zigzag(0.05)));
    expect(clean?.fit).toBeGreaterThan(gpaTrendRule.minFit);
    expect(courseTrendLine(course(16, 0.04, zigzag(0.2)))).toBeUndefined();
  });

  it("leaves out a line that runs past 4.0", () => {
    expect(courseTrendLine(course(16, 0.08, () => 0, 3.5))).toBeUndefined();
    expect(courseTrendLine(course(16, 0.04, () => 0, 3.5))).toBeDefined();
  });
});

describe("trendPoints", () => {
  it("keeps graded terms, oldest first, with their GPA and students", () => {
    const counts = { A: 2, AB: 0, B: 2, BC: 0, C: 0, D: 0, F: 0 };
    expect(
      trendPoints([
        { kind: "graded", term: term(1254), counts },
        { kind: "no-grades", term: term(1246) },
        { kind: "graded", term: term(1252), counts },
      ]),
    ).toEqual([
      { term: term(1252), gpa: 3.5, students: 4 },
      { term: term(1254), gpa: 3.5, students: 4 },
    ]);
  });
});

describe("terms around the trend", () => {
  it("lists the fall and spring codes between two terms", () => {
    expect(gradedTermCodesBetween(term(1242), term(1254))).toEqual([
      1242, 1244, 1252, 1254,
    ]);
  });

  it("marks Spring 2020 to Spring 2021 as pandemic terms", () => {
    expect([1202, 1204, 1206, 1212, 1214, 1222].map(isPandemicTerm)).toEqual([
      false,
      true,
      true,
      true,
      true,
      false,
    ]);
  });

  it("rounds to the nearest 0.05", () => {
    expect(roundToTwentieth(2.712)).toBe(2.7);
    expect(roundToTwentieth(3.226)).toBe(3.25);
    expect(roundToTwentieth(0.024)).toBe(0);
  });
});
