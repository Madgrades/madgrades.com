import type { TermEnrollment } from "../course/enrollment-history.ts";
import type { TermSource } from "../course/term-source.ts";

/**
 * The students enrolled in a subject's courses each term, from the
 * Departmental Instructional Reports, with where each term's count comes
 * from. A cross-listed course counts once, with all of its students.
 */
export interface SubjectEnrollment {
  /** Each term the subject has courses in, oldest first. */
  readonly terms: readonly TermEnrollment[];
  /** The report pages and CSV lines of the subject's own listings, by term. */
  readonly sources: readonly TermSource[];
}
