import type { Grades } from "../grades/grades.ts";
import type { GuideCitation } from "./guide-requisites.ts";

/** A course on a subject's "Where to start". */
export interface StartingCourse {
  readonly code: string;
  readonly title: string;
  /** Its listings in its latest term, such as `COMP SCI 220`. */
  readonly codes: readonly string[];
  readonly grades: Grades;
  /** Its requisites exactly as the Guide prints them, such as `MATH 217 or 221`. Never empty. */
  readonly requisites: string;
}

/**
 * A subject's "Where to start": first courses that others build on or that
 * many students take, each group in course number order. api-v2 decides which
 * qualify; the site shows them all.
 */
export interface WhereToStart {
  /** Open to a student with no university credit and no placement. */
  readonly starting: readonly StartingCourse[];
  /** Entered by placement, or after courses in other subjects. */
  readonly afterAnother: readonly StartingCourse[];
  /**
   * Whether a listed course is a language's first semester and later ones,
   * which are never listed, are offered. Not every language has a placement
   * test.
   */
  readonly laterSemesters: boolean;
  /** The Guide edition the requisites come from, with no page. */
  readonly source: GuideCitation | undefined;
}
