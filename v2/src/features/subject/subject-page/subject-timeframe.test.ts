import { describe, expect, it } from "vitest";
import {
  noNonLetterGrades,
  nonLetterFromCounts,
} from "../../../domain/grades/non-letter-grades.ts";
import type { SubjectView } from "../../../domain/subject/subject-view.ts";
import type { Term } from "../../../domain/terms/term.ts";
import { scopeSubjectToTimeframe } from "./subject-timeframe.ts";

const termOld: Term = {
  code: 1182,
  season: "fall",
  year: 2017,
  label: "Fall 2017",
};
const termNew: Term = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
};

const countsA = { A: 10, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 };
const countsB = { A: 0, AB: 0, B: 10, BC: 0, C: 0, D: 0, F: 0 };

const view: SubjectView = {
  subject: {
    code: "266",
    name: "Computer Sciences",
    abbreviation: "COMP SCI",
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
  courses: { items: [], total: 0 },
  courseRows: [],
};

describe("scopeSubjectToTimeframe", () => {
  it("scopes grades and span to the 5-year window", () => {
    const scoped = scopeSubjectToTimeframe(
      view,
      { kind: "preset", preset: "5y" },
      termNew.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({ kind: "preset", preset: "5y" });
    expect(scoped.grades).toEqual({ kind: "graded", counts: countsA });
    expect(scoped.range).toEqual({ first: termNew, last: termNew });
    expect(scoped.fallback).toBeUndefined();
  });

  it("falls back to all time with a notice when the subject has no grades in the window", () => {
    const dormant: SubjectView = {
      ...view,
      range: { first: termOld, last: termOld },
      gpaSeries: [{ kind: "graded", term: termOld, counts: countsB }],
      grades: { kind: "graded", counts: countsB },
    };
    const scoped = scopeSubjectToTimeframe(
      dormant,
      { kind: "preset", preset: "5y" },
      termNew.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({
      kind: "preset",
      preset: "all",
    });
    expect(scoped.grades).toEqual({ kind: "graded", counts: countsB });
    expect(scoped.fallback).toEqual({
      kind: "dormant-subject",
      lastTerm: termOld,
      requested: { kind: "preset", preset: "5y" },
    });
  });

  it("honors custom term bounds", () => {
    const scoped = scopeSubjectToTimeframe(
      view,
      { kind: "custom", fromCode: 1180, toCode: 1200 },
      termNew.code,
    );
    expect(scoped.effectiveTimeframe).toEqual({
      kind: "custom",
      fromCode: 1180,
      toCode: 1200,
    });
    expect(scoped.grades).toEqual({ kind: "graded", counts: countsB });
    expect(scoped.range).toEqual({ first: termOld, last: termOld });
  });

  it("sums all-time course non-letter grades and omits them when scoped to a window", () => {
    const nl = nonLetterFromCounts({
      S: 20,
      U: 2,
      CR: 0,
      N: 0,
      P: 5,
      I: 0,
      NW: 0,
      NR: 0,
      Other: 0,
    });
    const withRows: SubjectView = {
      ...view,
      courseRows: [
        {
          course: {
            id: "c1",
            code: "gxsj",
            number: "577",
            subjectCodes: ["266"],
            title: "Algorithms",
            graded: 100,
            averageGraded: 50,
            gpa: 3.5,
          },
          codes: ["COMP SCI 577"],
          cues: undefined,
          nonLetter: nl,
        },
      ],
    };
    const allTime = scopeSubjectToTimeframe(
      withRows,
      { kind: "preset", preset: "all" },
      termNew.code,
    );
    expect(allTime.nonLetter).toEqual(nl);

    const fiveYears = scopeSubjectToTimeframe(
      withRows,
      { kind: "preset", preset: "5y" },
      termNew.code,
    );
    expect(fiveYears.nonLetter).toEqual(noNonLetterGrades);
  });
});
