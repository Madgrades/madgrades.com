import type { Course, Instructor } from "../course/course.ts";
import type { GpaPoint } from "../course/course-view.ts";
import type { Grades } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";

/** A course on the instructor page, with the instructor's grades in it. */
export interface InstructorCourse {
  readonly course: Course;
  readonly grades: Grades;
  /** The first and last years they taught it. */
  readonly years: { readonly first: number; readonly last: number };
  /** Their grade reports with grades in it: `grades` over this is their average class size. */
  readonly reports: number;
}

/**
 * The instructor page's state, ready to render, as the API's instructor page
 * method shapes it.
 */
export interface InstructorView {
  readonly instructor: Instructor;
  readonly grades: Grades;
  /** The first and last terms they're credited with grade reports in. */
  readonly range: { readonly first: Term; readonly last: Term } | undefined;
  /** Their GPA over time, oldest first: only terms with grades. */
  readonly gpaSeries: readonly GpaPoint[];
  /** Their courses, the latest taught first. */
  readonly courses: readonly InstructorCourse[];
}
