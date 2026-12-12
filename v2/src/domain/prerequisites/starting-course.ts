import type { Grades } from "../grades/grades.ts";
import type { GuideCitation } from "./prerequisites-view.ts";

/**
 * A course on a subject's "Where to start", with how much it leads to.
 * Counts are of courses offered in the last 5 academic years.
 */
export interface StartingCourse {
  readonly code: string;
  readonly title: string;
  /** Its listings in its latest term, such as `COMP SCI 220`. */
  readonly codes: readonly string[];
  readonly grades: Grades;
  /** Courses it leads to, directly or through others. */
  readonly laterCount: number;
  /** Subjects those courses are listed under. */
  readonly laterSubjectCount: number;
}

/** A subject's "Where to start": courses that need no course first, then key next steps. */
export interface WhereToStart {
  readonly starting: readonly StartingCourse[];
  readonly nextSteps: readonly StartingCourse[];
  /** The Guide edition the requisites come from, with no page. */
  readonly source: GuideCitation | undefined;
}

/** Fewest courses a course must lead to before it's worth suggesting. */
export const fewestLater = 3;

/**
 * Whether a course belongs on "Where to start": undergraduate (numbered
 * under 700 in every listing) and leading to at least a few courses. A
 * graduate course with nothing else before it ranks only for lack of
 * others, and a first-year can't take it.
 */
export function isSuggested(course: StartingCourse): boolean {
  return (
    course.laterCount >= fewestLater &&
    course.codes.every((code) => Number(/(\d+)$/.exec(code)?.[1] ?? 0) < 700)
  );
}

/** A subject's "Where to start" with only the courses worth suggesting. */
export function suggestedOnly(whereToStart: WhereToStart): WhereToStart {
  return {
    ...whereToStart,
    starting: whereToStart.starting.filter(isSuggested),
    nextSteps: whereToStart.nextSteps.filter(isSuggested),
  };
}
