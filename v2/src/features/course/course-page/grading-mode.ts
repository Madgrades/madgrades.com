import type { CourseGrades } from "../../../domain/course/course.ts";
import type { CourseSelection } from "../../../domain/course/course-view.ts";
import { gradedTotal, type Grades } from "../../../domain/grades/grades.ts";
import {
  nonLetterTotal,
  type NonLetterGrades,
} from "../../../domain/grades/non-letter-grades.ts";
import { termFromCode, type Term } from "../../../domain/terms/term.ts";
import {
  isTermInBounds,
  type TermBounds,
} from "../../../domain/terms/timeframe.ts";

/** How many letter and non-letter grades a selection has in one term. */
export interface TermGradeKinds {
  readonly termCode: number;
  readonly letters: number;
  readonly nonLetter: number;
}

interface TermSpan {
  readonly first: Term;
  readonly last: Term;
}

function lettersIn(grades: Grades): number {
  return grades.kind === "graded" ? gradedTotal(grades.counts) : 0;
}

function nonLetterIn(nonLetter: NonLetterGrades | undefined): number {
  return nonLetter?.kind === "some" ? nonLetterTotal(nonLetter.counts) : 0;
}

/**
 * The selection's letter and non-letter grade counts in each term it has
 * grades in, oldest first: an instructor's own sections, only the chosen
 * term, and only terms in `bounds`.
 */
export function selectionTermGradeKinds(
  selection: Pick<CourseSelection, "instructorId" | "termCode">,
  courseGrades: CourseGrades,
  bounds: TermBounds | undefined,
): readonly TermGradeKinds[] {
  const { instructorId, termCode } = selection;
  return courseGrades.offerings
    .filter((o) =>
      termCode === undefined
        ? isTermInBounds(o.termCode, bounds)
        : o.termCode === termCode,
    )
    .flatMap((o): TermGradeKinds[] => {
      const sections =
        instructorId === undefined
          ? undefined
          : o.sections.filter((s) => s.instructorIds.includes(instructorId));
      const letters =
        sections === undefined
          ? lettersIn(o.grades)
          : sections.reduce((sum, s) => sum + lettersIn(s.grades), 0);
      const nonLetter =
        sections === undefined
          ? nonLetterIn(o.nonLetter)
          : sections.reduce((sum, s) => sum + nonLetterIn(s.nonLetter), 0);
      return letters + nonLetter > 0
        ? [{ termCode: o.termCode, letters, nonLetter }]
        : [];
    })
    .sort((a, b) => a.termCode - b.termCode);
}

function spanOf(codes: readonly number[]): TermSpan | undefined {
  const first = termFromCode(codes[0] ?? 0);
  const last = termFromCode(codes[codes.length - 1] ?? 0);
  return first === undefined || last === undefined
    ? undefined
    : { first, last };
}

/**
 * When grading switched (some terms have A to F grades and some only
 * non-letter grades): the terms each kind comes from. Undefined otherwise,
 * including when every term mixes both.
 */
export function gradingModeSpans(
  terms: readonly TermGradeKinds[],
): { readonly letter: TermSpan; readonly nonLetter: TermSpan } | undefined {
  const switched =
    terms.some((term) => term.letters > 0) &&
    terms.some((term) => term.letters === 0 && term.nonLetter > 0);
  if (!switched) {
    return undefined;
  }
  const letter = spanOf(
    terms.filter((term) => term.letters > 0).map((term) => term.termCode),
  );
  const nonLetter = spanOf(
    terms.filter((term) => term.nonLetter > 0).map((term) => term.termCode),
  );
  return letter === undefined || nonLetter === undefined
    ? undefined
    : { letter, nonLetter };
}
