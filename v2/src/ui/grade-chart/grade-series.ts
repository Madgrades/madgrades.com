import type { Grades } from "../../domain/grades/grades.ts";
import type { NonLetterGrades } from "../../domain/grades/non-letter-grades.ts";
import type { FootnoteRef } from "../../domain/share/footnote-mark.ts";

/** One distribution on a grade chart: a course, or the second compared one. */
export interface GradeSeries {
  readonly name: string;
  readonly tone: "primary" | "compare";
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
  /** A page for what the series counts, such as a subject average's subject. */
  readonly href?: string | undefined;
  /** This series' GPA calculation further down the page, for the legend's dagger. */
  readonly footnote?: FootnoteRef | undefined;
  /**
   * When the series switched grading mode (some terms only non-letter
   * grades): the terms its A to F and its non-letter grades come from, such
   * as "Spring 1997 to Spring 2009".
   */
  readonly modeSpans?:
    { readonly letter: string; readonly nonLetter: string } | undefined;
}
