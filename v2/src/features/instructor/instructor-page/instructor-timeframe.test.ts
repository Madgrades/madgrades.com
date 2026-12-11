import { describe, expect, it } from "vitest";
import { nonLetterFromCounts } from "../../../domain/grades/non-letter-grades.ts";
import type { InstructorOffering } from "../../../domain/instructor/instructor-timeline.ts";
import type { InstructorView } from "../../../domain/instructor/instructor-view.ts";
import type { Term } from "../../../domain/terms/term.ts";
import {
  gradedTermSpan,
  scopeInstructorToTimeframe,
} from "./instructor-timeframe.ts";

const termOld: Term = {
  code: 1182,
  season: "fall",
  year: 2017,
  label: "Fall 2017",
};
const termMid: Term = {
  code: 1222,
  season: "fall",
  year: 2021,
  label: "Fall 2021",
};
const termNew: Term = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
};
const terms = new Map<number, Term>([
  [termOld.code, termOld],
  [termMid.code, termMid],
  [termNew.code, termNew],
]);

const countsA = { A: 10, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 };
const countsB = { A: 0, AB: 0, B: 10, BC: 0, C: 0, D: 0, F: 0 };

const view: InstructorView = {
  instructor: {
    id: "7",
    code: "vzghw",
    name: "MARC RENAULT",
    graded: 20,
    averageGraded: 10,
    gpa: 3.5,
  },
  grades: {
    kind: "graded",
    counts: { A: 10, AB: 0, B: 10, BC: 0, C: 0, D: 0, F: 0 },
  },
  range: { first: termOld, last: termNew },
  gpaSeries: [
    { kind: "graded", term: termOld, counts: countsB },
    { kind: "graded", term: termNew, counts: countsA },
  ],
  courses: [
    {
      course: {
        id: "c1",
        code: "aaaa",
        number: "577",
        subjectCodes: ["266"],
        title: "Algorithms",
        graded: 10,
        averageGraded: 10,
        gpa: 4.0,
      },
      grades: { kind: "graded", counts: countsA },
      years: { first: 2026, last: 2026 },
    },
    {
      course: {
        id: "c2",
        code: "bbbb",
        number: "300",
        subjectCodes: ["266"],
        title: "Programming II",
        graded: 10,
        averageGraded: 10,
        gpa: 3.0,
      },
      grades: { kind: "graded", counts: countsB },
      years: { first: 2017, last: 2017 },
    },
  ],
};

const offerings: InstructorOffering[] = [
  {
    courseId: "c1",
    termCode: termNew.code,
    sectionCount: 1,
    grades: { kind: "graded", counts: countsA },
  },
  {
    courseId: "c2",
    termCode: termOld.code,
    sectionCount: 1,
    grades: { kind: "graded", counts: countsB },
  },
];

const termScheduled: Term = {
  code: 1272,
  season: "fall",
  year: 2026,
  label: "Fall 2026",
};

describe("gradedTermSpan", () => {
  it("spans only the terms whose grades are in the sum", () => {
    expect(
      gradedTermSpan([
        { kind: "no-grades", term: termScheduled },
        { kind: "graded", term: termNew, counts: countsA },
        { kind: "graded", term: termOld, counts: countsB },
      ]),
    ).toEqual({ first: termOld, last: termNew });
  });

  it("is undefined with no graded terms", () => {
    expect(
      gradedTermSpan([{ kind: "no-grades", term: termScheduled }]),
    ).toBeUndefined();
  });
});

describe("scopeInstructorToTimeframe", () => {
  it("names all time by the graded terms, not a scheduled term with no grades", () => {
    const scheduledView: InstructorView = {
      ...view,
      range: { first: termOld, last: termScheduled },
      gpaSeries: [
        ...view.gpaSeries,
        { kind: "no-grades", term: termScheduled },
      ],
    };
    const scoped = scopeInstructorToTimeframe(
      scheduledView,
      offerings,
      terms,
      { kind: "preset", preset: "all" },
      termNew.code,
    );
    expect(scoped.range).toEqual({ first: termOld, last: termNew });
  });

  it("scopes courses, offerings, grades, and span to the 5-year window", () => {
    const scoped = scopeInstructorToTimeframe(
      view,
      offerings,
      terms,
      { kind: "preset", preset: "5y" },
      termNew.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({ kind: "preset", preset: "5y" });
    expect(scoped.fallback).toBeUndefined();
    expect(scoped.range).toEqual({ first: termNew, last: termNew });
    expect(scoped.courses.map((c) => c.course.id)).toEqual(["c1"]);
    expect(scoped.offerings).toHaveLength(1);
    expect(scoped.grades).toEqual({ kind: "graded", counts: countsA });
  });

  it("falls back to all time with a notice when the instructor has no grades in the window", () => {
    const oldCourse = view.courses[1];
    const oldOffering = offerings[1];
    if (oldCourse === undefined || oldOffering === undefined) {
      throw new Error("missing fixture");
    }
    const retiredView: InstructorView = {
      ...view,
      range: { first: termOld, last: termOld },
      gpaSeries: [{ kind: "graded", term: termOld, counts: countsB }],
      courses: [oldCourse],
    };
    const scoped = scopeInstructorToTimeframe(
      retiredView,
      [oldOffering],
      terms,
      { kind: "preset", preset: "5y" },
      termNew.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({
      kind: "preset",
      preset: "all",
    });
    expect(scoped.fallback).toEqual({
      kind: "inactive-instructor",
      lastTerm: termOld,
      requested: { kind: "preset", preset: "5y" },
    });
    expect(scoped.courses).toHaveLength(1);
    expect(scoped.range).toEqual({ first: termOld, last: termOld });
  });

  it("honors custom term bounds", () => {
    const scoped = scopeInstructorToTimeframe(
      view,
      offerings,
      terms,
      { kind: "custom", fromCode: termOld.code, toCode: termMid.code },
      termNew.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({
      kind: "custom",
      fromCode: termOld.code,
      toCode: termMid.code,
    });
    expect(scoped.courses.map((c) => c.course.id)).toEqual(["c2"]);
    expect(scoped.grades).toEqual({ kind: "graded", counts: countsB });
  });

  it("sums non-letter grades within the active timeframe window", () => {
    const nlNew = nonLetterFromCounts({
      S: 12,
      U: 1,
      CR: 0,
      N: 0,
      P: 0,
      I: 0,
      NW: 0,
      NR: 0,
      Other: 0,
    });
    const nlOld = nonLetterFromCounts({
      S: 4,
      U: 0,
      CR: 0,
      N: 0,
      P: 8,
      I: 0,
      NW: 0,
      NR: 0,
      Other: 0,
    });
    const offeringsWithNonLetter = offerings.map((o) => ({
      ...o,
      nonLetter: o.termCode === termNew.code ? nlNew : nlOld,
    }));
    const scoped = scopeInstructorToTimeframe(
      view,
      offeringsWithNonLetter,
      terms,
      { kind: "preset", preset: "5y" },
      termNew.code,
    );
    expect(scoped.nonLetter).toEqual(nlNew);
  });
});
