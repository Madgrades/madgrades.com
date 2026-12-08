import { describe, expect, it } from "vitest";
import type { CourseGrades } from "../domain/course/course.ts";
import { gradesFromCounts, noGrades } from "../domain/grades/grades.ts";
import type { Term } from "../domain/terms/term.ts";
import { newestGradedTerm } from "./load-chrome.ts";

const term = (code: number, label: string): [number, Term] => [
  code,
  { code, label, season: "spring", year: 2026 },
];
const terms = new Map([
  term(1264, "Spring 2026"),
  term(1266, "Summer 2026"),
  term(1272, "Fall 2026"),
]);
const graded = gradesFromCounts({ A: 1, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 });
const course = (...offerings: [number, typeof graded][]): CourseGrades => ({
  total: graded,
  offerings: offerings.map(([termCode, grades]) => ({
    termCode,
    grades,
    sections: [],
  })),
  instructors: new Map(),
});

describe("newestGradedTerm", () => {
  it("skips newer terms with offerings but no grades yet, as v1 did", () => {
    expect(
      newestGradedTerm(terms, [
        course([1264, graded], [1272, noGrades]),
        undefined,
        course([1262, graded]),
      ])?.label,
    ).toBe("Spring 2026");
  });

  it("is unknown when nothing has grades", () => {
    expect(newestGradedTerm(terms, [course([1272, noGrades])])).toBeUndefined();
  });
});
