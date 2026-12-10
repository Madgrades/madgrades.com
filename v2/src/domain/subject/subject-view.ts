import type { Course, Subject } from "../course/course.ts";
import type { CourseCues } from "../course/course-cues.ts";
import type { GpaPoint } from "../course/course-view.ts";
import type { Grades } from "../grades/grades.ts";
import type { NonLetterGrades } from "../grades/non-letter-grades.ts";
import type { Term } from "../terms/term.ts";

/** One course row in a subject catalog, with its codes and offering cues. */
export interface SubjectCourseRow {
  readonly course: Course;
  readonly codes: readonly string[];
  readonly cues: CourseCues | undefined;
  readonly nonLetter?: NonLetterGrades | undefined;
}

/**
 * The subject page's state, ready to render, as the API's subject page
 * method shapes it.
 */
export interface SubjectView {
  readonly subject: Subject;
  /** The grades of the grade reports listed under the subject. */
  readonly grades: Grades;
  /** The first and last terms of those reports. */
  readonly range: { readonly first: Term; readonly last: Term } | undefined;
  /** Its GPA over time, oldest first: only terms with grades. */
  readonly gpaSeries: readonly GpaPoint[];
  /** The page of its courses asked for, each with its own totals. */
  readonly courses: {
    readonly items: readonly Course[];
    /** How many courses the subject has. */
    readonly total: number;
  };
  /** The courses with their grade distributions and offering cues. */
  readonly courseRows: readonly SubjectCourseRow[];
}
