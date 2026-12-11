import { describe, expect, it } from "vitest";
import type { CourseGrades } from "../../../domain/course/course.ts";
import { gradesFromCounts, noGrades } from "../../../domain/grades/grades.ts";
import {
  nonLetterFromCounts,
  noNonLetterGrades,
} from "../../../domain/grades/non-letter-grades.ts";
import { gradingModeSpans, selectionTermGradeKinds } from "./grading-mode.ts";

const letters = gradesFromCounts({
  A: 10,
  AB: 0,
  B: 5,
  BC: 0,
  C: 0,
  D: 0,
  F: 0,
});
const su = (s: number) =>
  nonLetterFromCounts({
    S: s,
    U: 1,
    CR: 0,
    N: 0,
    P: 0,
    I: 0,
    NW: 0,
    NR: 0,
    Other: 0,
  });

// As POP HLTH 717: letter grades to Spring 2008 (1084, with one S), then
// S/U only; Nieto taught both ways.
const switched: CourseGrades = {
  total: letters,
  instructors: new Map(),
  offerings: [
    {
      termCode: 1074,
      grades: letters,
      nonLetter: noNonLetterGrades,
      sections: [{ section: "001", instructorIds: ["nieto"], grades: letters }],
    },
    {
      termCode: 1084,
      grades: letters,
      nonLetter: su(0),
      sections: [
        {
          section: "001",
          instructorIds: ["nieto"],
          grades: letters,
          nonLetter: su(0),
        },
      ],
    },
    {
      termCode: 1092,
      grades: noGrades,
      nonLetter: su(40),
      sections: [
        {
          section: "001",
          instructorIds: ["nieto"],
          grades: noGrades,
          nonLetter: su(20),
        },
        {
          section: "002",
          instructorIds: ["remington"],
          grades: noGrades,
          nonLetter: su(20),
        },
      ],
    },
    {
      termCode: 1094,
      grades: noGrades,
      nonLetter: noNonLetterGrades,
      sections: [],
    },
    {
      termCode: 1102,
      grades: noGrades,
      nonLetter: su(50),
      sections: [
        {
          section: "001",
          instructorIds: ["remington"],
          grades: noGrades,
          nonLetter: su(50),
        },
      ],
    },
  ],
};

const all = { instructorId: undefined, termCode: undefined };

describe("selectionTermGradeKinds", () => {
  it("counts each kind per term with grades, oldest first", () => {
    expect(selectionTermGradeKinds(all, switched, undefined)).toEqual([
      { termCode: 1074, letters: 15, nonLetter: 0 },
      { termCode: 1084, letters: 15, nonLetter: 1 },
      { termCode: 1092, letters: 0, nonLetter: 41 },
      { termCode: 1102, letters: 0, nonLetter: 51 },
    ]);
  });

  it("counts an instructor's own sections only", () => {
    expect(
      selectionTermGradeKinds(
        { instructorId: "remington", termCode: undefined },
        switched,
        undefined,
      ),
    ).toEqual([
      { termCode: 1092, letters: 0, nonLetter: 21 },
      { termCode: 1102, letters: 0, nonLetter: 51 },
    ]);
  });

  it("keeps a chosen term, or the terms in bounds", () => {
    expect(
      selectionTermGradeKinds(
        { instructorId: undefined, termCode: 1092 },
        switched,
        undefined,
      ),
    ).toEqual([{ termCode: 1092, letters: 0, nonLetter: 41 }]);
    expect(
      selectionTermGradeKinds(all, switched, { minCode: 1090, maxCode: 1110 }),
    ).toEqual([
      { termCode: 1092, letters: 0, nonLetter: 41 },
      { termCode: 1102, letters: 0, nonLetter: 51 },
    ]);
  });
});

describe("gradingModeSpans", () => {
  it("dates each kind when some terms have only non-letter grades", () => {
    const spans = gradingModeSpans(
      selectionTermGradeKinds(all, switched, undefined),
    );
    expect(spans?.letter.first.code).toBe(1074);
    expect(spans?.letter.last.code).toBe(1084);
    expect(spans?.nonLetter.first.code).toBe(1084);
    expect(spans?.nonLetter.last.code).toBe(1102);
  });

  it("says nothing when grading never switched", () => {
    expect(
      gradingModeSpans([
        { termCode: 1084, letters: 15, nonLetter: 1 },
        { termCode: 1094, letters: 12, nonLetter: 0 },
      ]),
    ).toBeUndefined();
    expect(
      gradingModeSpans([
        { termCode: 1092, letters: 0, nonLetter: 41 },
        { termCode: 1102, letters: 0, nonLetter: 51 },
      ]),
    ).toBeUndefined();
  });
});
