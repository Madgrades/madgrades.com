import type { GradeCounts, Grades } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import type { CatalogDesignations, EnrollmentRank } from "./course-tags.ts";
import type { GuideRequisites } from "../prerequisites/guide-requisites.ts";
import type { TermSource } from "./term-source.ts";

/** What the course page shows: everything, one instructor, one term, or both. */
export interface CourseSelection {
  readonly instructorId: string | undefined;
  readonly termCode: number | undefined;
}

/** A point of the GPA over time chart. */
export type GpaPoint =
  | {
      readonly kind: "graded";
      readonly term: Term;
      readonly counts: GradeCounts;
    }
  | { readonly kind: "no-grades"; readonly term: Term };

/**
 * A choice in the instructor picker: the instructor's GPA in the course and
 * the first and last years they taught it.
 */
export interface InstructorOption {
  readonly id: string;
  readonly name: string;
  readonly gpa: number | undefined;
  readonly years: { readonly first: number; readonly last: number } | undefined;
}

/** A choice in the term picker, with the offering's GPA that term. */
export type TermOption = Term & { readonly gpa: number | undefined };

/**
 * The course page's state for a selection, ready to render, as the API's
 * course page method shapes it: the selection, its options in display order
 * and its series are decided there.
 */
export interface CourseView {
  /** Instructors with grades, only those who taught the selected term. */
  readonly instructorOptions: readonly InstructorOption[];
  /** Terms with grades for the selected instructor, newest first. */
  readonly termOptions: readonly TermOption[];
  readonly selection: CourseSelection;
  /**
   * The subject codes of the course's listings in its latest term, for the
   * heading: the one most students took first.
   */
  readonly latestSubjectCodes: readonly string[];
  /** Whether the course has a prerequisites page to link to. */
  readonly hasPrerequisitesPage: boolean;
  /** Its requisites in the newest Guide; undefined when the API doesn't say. */
  readonly requisites?: GuideRequisites | undefined;
  /** How many courses list it as a requisite; undefined until the API says. */
  readonly laterCourseCount?: number | undefined;
  /** The whole course's grades, which a selection is compared against. */
  readonly cumulative: Grades;
  readonly grades: Grades;
  /** The first and last terms with grades in the selection. */
  readonly range: { readonly first: Term; readonly last: Term } | undefined;
  /** The selection's GPA over time, oldest first; gaps where none were given. */
  readonly gpaSeries: readonly GpaPoint[];
  /** The whole course's GPA over time, drawn behind a selected instructor's. */
  readonly cumulativeGpaSeries: readonly GpaPoint[];
  /** Per-term provenance links back to Registrar PDFs and CSV rows. */
  readonly termSources?: readonly TermSource[] | undefined;
  /**
   * Where each term's enrollment comes from in the Departmental
   * Instructional Reports, summers included; empty until the API has them.
   */
  readonly enrollmentSources?: readonly TermSource[] | undefined;
  /** Its place among UW's 100 largest courses in the newest ranked year. */
  readonly enrollmentRank?: EnrollmentRank | undefined;
  /** Its Course Designation line in the newest Guide. */
  readonly designations?: CatalogDesignations | undefined;
}
