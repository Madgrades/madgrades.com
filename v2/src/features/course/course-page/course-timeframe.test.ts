import { describe, expect, it } from "vitest";
import type { CourseGrades } from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import { gpaOf, gradesFromCounts, type GradeCounts } from "../../../domain/grades/grades.ts";
import { nonLetterFromCounts } from "../../../domain/grades/non-letter-grades.ts";
import { scopeCourseToTimeframe } from "./course-timeframe.ts";

const fall2010 = { code: 1112, season: "fall", year: 2010, label: "Fall 2010" } as const;
const spring2016 = { code: 1164, season: "spring", year: 2016, label: "Spring 2016" } as const;
const fall2021 = { code: 1222, season: "fall", year: 2021, label: "Fall 2021" } as const;
const spring2026 = { code: 1264, season: "spring", year: 2026, label: "Spring 2026" } as const;

const lowCounts: GradeCounts = { A: 10, AB: 10, B: 40, BC: 20, C: 20, D: 0, F: 0 }; // GPA 2.85
const highCounts: GradeCounts = { A: 70, AB: 20, B: 10, BC: 0, C: 0, D: 0, F: 0 }; // GPA 3.80
const combinedCounts: GradeCounts = { A: 80, AB: 30, B: 50, BC: 20, C: 20, D: 0, F: 0 }; // GPA 3.325

function makeView(overrides: Partial<CourseView> = {}): CourseView {
  return {
    instructorOptions: [
      { id: "old", name: "Old Prof", gpa: 2.85, years: { first: 2010, last: 2016 } },
      { id: "new", name: "New Prof", gpa: 3.8, years: { first: 2021, last: 2026 } },
    ],
    termOptions: [
      { ...spring2026, gpa: 3.8 },
      { ...fall2021, gpa: 3.8 },
      { ...fall2010, gpa: 2.85 },
    ],
    selection: { instructorId: undefined, termCode: undefined },
    latestSubjectCodes: ["266"],
    cumulative: gradesFromCounts(combinedCounts),
    grades: gradesFromCounts(combinedCounts),
    range: { first: fall2010, last: spring2026 },
    gpaSeries: [
      { kind: "graded", term: fall2010, counts: lowCounts },
      { kind: "graded", term: fall2021, counts: highCounts },
      { kind: "graded", term: spring2026, counts: highCounts },
    ],
    cumulativeGpaSeries: [
      { kind: "graded", term: fall2010, counts: lowCounts },
      { kind: "graded", term: fall2021, counts: highCounts },
      { kind: "graded", term: spring2026, counts: highCounts },
    ],
    ...overrides,
  };
}

const courseGrades: CourseGrades = {
  total: gradesFromCounts(combinedCounts),
  offerings: [
    {
      termCode: fall2010.code,
      grades: gradesFromCounts(lowCounts),
      sections: [{ section: "001", instructorIds: ["old"], grades: gradesFromCounts(lowCounts) }],
    },
    {
      termCode: fall2021.code,
      grades: gradesFromCounts(highCounts),
      sections: [{ section: "001", instructorIds: ["new"], grades: gradesFromCounts(highCounts) }],
    },
    {
      termCode: spring2026.code,
      grades: gradesFromCounts(highCounts),
      sections: [{ section: "001", instructorIds: ["new"], grades: gradesFromCounts(highCounts) }],
    },
  ],
  instructors: new Map([
    ["old", gradesFromCounts(lowCounts)],
    ["new", gradesFromCounts(highCounts)],
  ]),
};

describe("scopeCourseToTimeframe", () => {
  it("computes 5-year scoped cumulative GPA and range from offerings", () => {
    const scoped = scopeCourseToTimeframe(
      makeView(),
      courseGrades,
      { kind: "preset", preset: "5y" },
      spring2026.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({ kind: "preset", preset: "5y" });
    expect(scoped.fallback).toBeUndefined();
    expect(scoped.cumulativeRange).toEqual({ first: fall2021, last: spring2026 });
    expect(scoped.cumulative.kind).toBe("graded");
    if (scoped.cumulative.kind === "graded") {
      expect(gpaOf(scoped.cumulative.counts)).toBeCloseTo(3.8, 2);
    }
  });

  it("surfaces a drift hint on All time when 5-year GPA differs by >= 0.15", () => {
    const scoped = scopeCourseToTimeframe(
      makeView(),
      courseGrades,
      { kind: "preset", preset: "all" },
      spring2026.code,
    );
    expect(scoped.driftHint).toBeDefined();
    expect(scoped.driftHint?.fiveYearGpa).toBeCloseTo(3.8, 2);
  });

  it("omits drift hint when 5-year GPA is within 0.15 of all-time GPA", () => {
    const steadyView = makeView({
      cumulative: gradesFromCounts(highCounts),
      grades: gradesFromCounts(highCounts),
      gpaSeries: [
        { kind: "graded", term: fall2010, counts: highCounts },
        { kind: "graded", term: spring2026, counts: highCounts },
      ],
      cumulativeGpaSeries: [
        { kind: "graded", term: fall2010, counts: highCounts },
        { kind: "graded", term: spring2026, counts: highCounts },
      ],
    });
    const scoped = scopeCourseToTimeframe(
      steadyView,
      undefined,
      { kind: "preset", preset: "all" },
      spring2026.code,
    );
    expect(scoped.driftHint).toBeUndefined();
  });

  it("falls back to All time with retired-course notice when 0 graded terms exist in window", () => {
    const retiredView = makeView({
      cumulative: gradesFromCounts(lowCounts),
      grades: gradesFromCounts(lowCounts),
      range: { first: fall2010, last: spring2016 },
      gpaSeries: [
        { kind: "graded", term: fall2010, counts: lowCounts },
        { kind: "graded", term: spring2016, counts: lowCounts },
      ],
      cumulativeGpaSeries: [
        { kind: "graded", term: fall2010, counts: lowCounts },
        { kind: "graded", term: spring2016, counts: lowCounts },
      ],
    });
    const retiredGrades: CourseGrades = {
      total: gradesFromCounts(lowCounts),
      offerings: [
        { termCode: fall2010.code, grades: gradesFromCounts(lowCounts), sections: [] },
        { termCode: spring2016.code, grades: gradesFromCounts(lowCounts), sections: [] },
      ],
      instructors: new Map(),
    };
    const scoped = scopeCourseToTimeframe(
      retiredView,
      retiredGrades,
      { kind: "preset", preset: "5y" },
      spring2026.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({ kind: "preset", preset: "all" });
    expect(scoped.fallback).toEqual({
      kind: "retired-course",
      lastTerm: spring2016,
      requested: { kind: "preset", preset: "5y" },
    });
    expect(scoped.cumulative).toEqual(gradesFromCounts(lowCounts));
    expect(scoped.cumulativeRange).toEqual({ first: fall2010, last: spring2016 });
  });

  it("falls back to All time when a selected instructor has 0 graded terms in the window", () => {
    const oldProfView = makeView({
      selection: { instructorId: "old", termCode: undefined },
      grades: gradesFromCounts(lowCounts),
      range: { first: fall2010, last: fall2010 },
      gpaSeries: [{ kind: "graded", term: fall2010, counts: lowCounts }],
    });
    const scoped = scopeCourseToTimeframe(
      oldProfView,
      courseGrades,
      { kind: "preset", preset: "5y" },
      spring2026.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({ kind: "preset", preset: "all" });
    expect(scoped.fallback).toEqual({
      kind: "instructor-empty",
      instructorName: "Old Prof",
      requested: { kind: "preset", preset: "5y" },
    });
  });

  it("scopes custom ranges inclusively", () => {
    const scoped = scopeCourseToTimeframe(
      makeView(),
      courseGrades,
      { kind: "custom", fromCode: fall2010.code, toCode: fall2010.code },
      spring2026.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({
      kind: "custom",
      fromCode: fall2010.code,
      toCode: fall2010.code,
    });
    expect(scoped.cumulativeRange).toEqual({ first: fall2010, last: fall2010 });
    expect(scoped.cumulative.kind).toBe("graded");
    if (scoped.cumulative.kind === "graded") {
      expect(gpaOf(scoped.cumulative.counts)).toBeCloseTo(2.85, 2);
    }
  });

  it("scopes non-letter grades by active timeframe window", () => {
    const nlOld = nonLetterFromCounts({
      S: 10,
      U: 1,
      CR: 0,
      N: 0,
      P: 0,
      I: 2,
      NW: 0,
      NR: 0,
      Other: 0,
    });
    const nlNew = nonLetterFromCounts({
      S: 5,
      U: 0,
      CR: 0,
      N: 0,
      P: 3,
      I: 0,
      NW: 0,
      NR: 0,
      Other: 0,
    });
    const gradesWithNonLetter: CourseGrades = {
      ...courseGrades,
      totalNonLetter: nonLetterFromCounts({
        S: 15,
        U: 1,
        CR: 0,
        N: 0,
        P: 3,
        I: 2,
        NW: 0,
        NR: 0,
        Other: 0,
      }),
      offerings: courseGrades.offerings.map((o) => ({
        ...o,
        nonLetter: o.termCode === fall2010.code ? nlOld : nlNew,
      })),
    };
    const scoped = scopeCourseToTimeframe(
      makeView(),
      gradesWithNonLetter,
      { kind: "preset", preset: "5y" },
      spring2026.code,
    );
    const expectedTwoRecent = nonLetterFromCounts({
      S: 10,
      U: 0,
      CR: 0,
      N: 0,
      P: 6,
      I: 0,
      NW: 0,
      NR: 0,
      Other: 0,
    });
    expect(scoped.nonLetter).toEqual(expectedTwoRecent);
    expect(scoped.cumulativeNonLetter).toEqual(expectedTwoRecent);
  });
});
