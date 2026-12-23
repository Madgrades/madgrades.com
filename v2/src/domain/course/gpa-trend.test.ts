import { describe, expect, it } from "vitest";
import { fewGradesBelow, gpaOf, gradedTotal } from "../grades/grades.ts";
import { termFromCode, type Term } from "../terms/term.ts";
import {
  courseTrendLine,
  fitGpaLine,
  gpaTrendRule,
  gradedTermCodesBetween,
  periodAverage,
  roundToTwentieth,
  stepEvidence,
  termTime,
  trendEnds,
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

  it(`counts only terms of ${String(fewGradesBelow)} or more grades toward the ${String(gpaTrendRule.minTerms)}`, () => {
    // 16 terms, each end's 3 years well over 100 grades: a course whose
    // terms each graded 29 shows its dots alone, as LCA 311's 8 did.
    const sized = (students: number) =>
      course(16, 0.05).map((point) => ({ ...point, students }));
    expect(courseTrendLine(sized(fewGradesBelow - 1))).toBeUndefined();
    expect(courseTrendLine(sized(fewGradesBelow))).toBeDefined();
    // 7 full terms among small ones aren't enough either.
    const mixed = course(16, 0.05).map((point, i) => ({
      ...point,
      students: i % 2 === 0 && i < 14 ? 60 : 10,
    }));
    expect(courseTrendLine(mixed)).toBeUndefined();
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

/** Terms from [term code, A, AB, B, BC, C, D, F] grade counts. */
const fromCounts = (
  rows: readonly (readonly [number, ...number[]])[],
): TrendPoint[] =>
  rows.map(([code, A = 0, AB = 0, B = 0, BC = 0, C = 0, D = 0, F = 0]) => {
    const counts = { A, AB, B, BC, C, D, F };
    return {
      term: term(code),
      gpa: gpaOf(counts),
      students: gradedTotal(counts),
    };
  });

// Marketing Analytics (/courses/igfa) on course-db 2026-12-11: two 1999
// terms with 18 grades, then nothing until Fall 2004.
const marketingAnalytics = fromCounts([
  [994, 6, 2, 2, 0, 0, 0, 0],
  [1002, 7, 1, 0, 0, 0, 0, 0],
  [1052, 10, 5, 1, 0, 0, 0, 0],
  [1064, 13, 8, 0, 0, 0, 0, 0],
  [1074, 7, 3, 0, 0, 0, 0, 0],
  [1084, 8, 5, 2, 0, 0, 0, 0],
  [1094, 9, 8, 0, 0, 0, 0, 0],
  [1104, 10, 9, 8, 0, 0, 0, 0],
  [1114, 9, 12, 9, 0, 0, 0, 0],
  [1124, 6, 6, 5, 0, 0, 0, 0],
  [1144, 11, 15, 9, 0, 0, 0, 0],
  [1154, 5, 6, 1, 0, 0, 0, 0],
  [1164, 10, 16, 11, 0, 0, 0, 0],
  [1174, 20, 6, 12, 2, 0, 0, 0],
  [1184, 10, 20, 8, 0, 0, 0, 0],
  [1194, 10, 13, 5, 0, 0, 0, 0],
  [1204, 12, 17, 10, 0, 0, 0, 0],
  [1214, 20, 11, 9, 2, 0, 0, 0],
  [1224, 13, 23, 14, 0, 0, 0, 0],
  [1234, 27, 29, 26, 0, 0, 0, 0],
  [1244, 26, 31, 32, 2, 0, 0, 0],
  [1254, 12, 13, 15, 2, 1, 0, 0],
  [1264, 17, 18, 8, 6, 0, 0, 1],
]);

// Groundwater Hydraulics on course-db 2026-12-11: 8 terms, 6 grades in 2004
// and 7 in 2025.
const groundwaterHydraulics = fromCounts([
  [1044, 2, 0, 1, 1, 1, 0, 1],
  [1094, 3, 4, 1, 1, 0, 1, 0],
  [1114, 4, 4, 6, 3, 0, 0, 0],
  [1134, 7, 1, 5, 0, 1, 0, 0],
  [1174, 6, 4, 5, 0, 0, 0, 0],
  [1194, 6, 4, 4, 1, 0, 0, 0],
  [1214, 7, 5, 3, 0, 0, 1, 0],
  [1254, 4, 1, 2, 0, 0, 0, 0],
]);

// PSYCH 202 on course-db 2026-12-11: [term code, GPA, students graded].
// About 2.7 until Fall 2014, about 3.2 from Spring 2015: one step.
const psych202: TrendPoint[] = (
  [
    [972, 2.63, 1665],
    [974, 2.64, 1300],
    [982, 2.63, 1719],
    [984, 2.68, 1383],
    [992, 2.68, 1890],
    [994, 2.78, 1397],
    [1002, 2.66, 1840],
    [1004, 2.76, 1400],
    [1012, 2.7, 1984],
    [1014, 2.81, 1575],
    [1022, 2.75, 2001],
    [1024, 2.79, 1590],
    [1032, 2.83, 1725],
    [1034, 2.77, 1577],
    [1042, 2.75, 1636],
    [1044, 2.82, 1294],
    [1052, 2.66, 1414],
    [1054, 2.66, 1305],
    [1062, 2.65, 1453],
    [1064, 2.7, 1294],
    [1072, 2.7, 1470],
    [1074, 2.72, 1176],
    [1082, 2.7, 1349],
    [1084, 2.8, 1054],
    [1092, 2.69, 1584],
    [1094, 2.78, 1152],
    [1102, 2.66, 1223],
    [1104, 2.74, 1034],
    [1112, 2.71, 1369],
    [1114, 2.73, 1124],
    [1122, 2.72, 1329],
    [1124, 2.79, 1084],
    [1132, 2.71, 1378],
    [1134, 2.76, 1157],
    [1142, 2.69, 1350],
    [1144, 2.71, 1174],
    [1152, 2.75, 1288],
    [1154, 3.13, 1141],
    [1162, 3.15, 1601],
    [1164, 3.21, 1190],
    [1172, 3.07, 1581],
    [1174, 3.21, 989],
    [1182, 3.09, 1805],
    [1184, 3.04, 948],
    [1192, 3.2, 1744],
    [1194, 3.11, 943],
    [1202, 3.22, 1940],
    [1204, 3.55, 798],
    [1212, 3.36, 1748],
    [1214, 3.56, 899],
    [1222, 3.21, 2277],
    [1224, 3.19, 1045],
    [1232, 3.02, 2210],
    [1234, 3.0, 980],
    [1242, 3.31, 1897],
    [1244, 3.49, 846],
    [1252, 3.34, 1783],
    [1254, 3.32, 709],
    [1262, 3.24, 1566],
    [1264, 3.1, 672],
  ] as const
).map(([code, gpa, students]) => ({ term: term(code), gpa, students }));

describe("the step check", () => {
  it("draws no line through PSYCH 202's one step, though its R² passes", () => {
    expect(fitGpaLine(psych202)?.fit).toBeGreaterThan(gpaTrendRule.minFit);
    expect(stepEvidence(psych202)).toBeGreaterThan(40);
    expect(courseTrendLine(psych202)).toBeUndefined();
  });

  it("keeps the line on a clean steady riser", () => {
    const riser = course(20, 0.04, (i) => (i % 3 === 0 ? 0.02 : -0.01));
    expect(stepEvidence(riser)).toBeLessThan(gpaTrendRule.maxStepEvidence);
    expect(courseTrendLine(riser)).toBeDefined();
  });

  it("drops a made-up step of 0.4 halfway through", () => {
    const stepped = course(
      20,
      0,
      (i) => (i < 10 ? 0 : 0.4) + (i % 2 === 0 ? 0.02 : -0.02),
    );
    expect(stepEvidence(stepped)).toBeGreaterThan(gpaTrendRule.maxStepEvidence);
    expect(courseTrendLine(stepped)).toBeUndefined();
  });

  it(`needs ${String(gpaTrendRule.minStepSide)} terms each side of a step`, () => {
    expect(stepEvidence(course(3, 0.1))).toBeUndefined();
    expect(stepEvidence(course(4, 0.1))).toBeDefined();
  });
});

describe("the caption's averages", () => {
  it("weights each term by its students", () => {
    const points: TrendPoint[] = [
      { term: term(1012), gpa: 2, students: 100 },
      { term: term(1014), gpa: 3, students: 300 },
      { term: term(1052), gpa: 4, students: 50 },
    ];
    expect(periodAverage(points.slice(0, 2))).toEqual({
      firstYear: 2000,
      lastYear: 2001,
      gpa: 2.75,
      grades: 400,
    });
    expect(periodAverage([])).toBeUndefined();
  });

  it("reads PSYCH 202's first and last 3 years, not the line's ends", () => {
    const line = fitGpaLine(psych202);
    if (line === undefined) {
      throw new Error("no line");
    }
    const ends = trendEnds(psych202);
    expect(ends?.early.firstYear).toBe(1996);
    expect(ends?.early.lastYear).toBe(1998);
    expect(ends?.late.firstYear).toBe(2024);
    expect(ends?.late.lastYear).toBe(2026);
    expect(roundToTwentieth(ends?.early.gpa ?? 0)).toBe(2.65);
    expect(roundToTwentieth(ends?.late.gpa ?? 0)).toBe(3.3);
    // The line starts below every one of the early terms.
    expect(line.start).toBeLessThan(2.6);
  });

  it(`widens Marketing Analytics' thin first years, and draws no line while they stay under ${String(gpaTrendRule.minEndGrades)} grades`, () => {
    // Its 1999 terms graded 18 students; the next term is Fall 2004.
    const ends = trendEnds(marketingAnalytics);
    expect(ends?.early.firstYear).toBe(1999);
    expect(ends?.early.grades).toBeLessThan(gpaTrendRule.minEndGrades);
    expect(courseTrendLine(marketingAnalytics)).toBeUndefined();
  });

  it(`draws no line on Groundwater Hydraulics, whose ends stay under ${String(gpaTrendRule.minEndGrades)} grades`, () => {
    // 8 terms, so at most 2 an end: 16 and 23 grades even widened. Every
    // other test passes: the thin ends alone drop it.
    const ends = trendEnds(groundwaterHydraulics);
    expect(ends?.early).toMatchObject({
      firstYear: 2004,
      lastYear: 2009,
      grades: 16,
    });
    expect(ends?.late).toMatchObject({
      firstYear: 2021,
      lastYear: 2025,
      grades: 23,
    });
    expect(stepEvidence(groundwaterHydraulics)).toBeLessThan(
      gpaTrendRule.maxStepEvidence,
    );
    expect(fitGpaLine(groundwaterHydraulics)?.fit).toBeGreaterThan(
      gpaTrendRule.minFit,
    );
    expect(courseTrendLine(groundwaterHydraulics)).toBeUndefined();
  });

  it(`keeps 3 years when they already hold ${String(gpaTrendRule.minEndGrades)} grades`, () => {
    const ends = trendEnds(course(20, 0.04));
    expect(ends?.early).toMatchObject({ firstYear: 2000, lastYear: 2002 });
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

  it("rounds to the nearest 0.05", () => {
    expect(roundToTwentieth(2.712)).toBe(2.7);
    expect(roundToTwentieth(3.226)).toBe(3.25);
    expect(roundToTwentieth(0.024)).toBe(0);
  });
});
