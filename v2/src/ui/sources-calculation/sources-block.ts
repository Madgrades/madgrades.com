import type { TermReportEntity } from "../../domain/course/data-issue-report.ts";
import type { TermCitation } from "../../domain/course/term-citations.ts";
import type { Grades } from "../../domain/grades/grades.ts";
import type { NonLetterGrades } from "../../domain/grades/non-letter-grades.ts";
import type { FootnoteMark } from "../../domain/share/footnote-mark.ts";

/**
 * One GPA the "Sources & calculation" disclosure explains: its weighted
 * math and the Registrar reports it sums. A filtered page has one per GPA
 * it shows (the selection and the whole course), each with its own anchor
 * so the † beside that GPA opens its calculation.
 */
export interface SourcesBlock {
  /** In-page anchor for this block; absent when the page has one block. */
  readonly anchorId?: string | undefined;
  /** The mark of the dagger beside this GPA, which the block's heading repeats. */
  readonly mark: FootnoteMark;
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
  readonly scopeLabel?: string | undefined;
  readonly range?: string | undefined;
  readonly citations: readonly TermCitation[];
  /**
   * Optional JSON endpoint returning the block's citation rows on demand when
   * `#sources` opens, keeping the headline MathML equation inline.
   */
  readonly citationsHref?: string | undefined;
  /**
   * Whose reports these are, when it differs from the page's own (a compared
   * course), so each row's "Report a data issue" names the right course.
   */
  readonly reportEntity?: TermReportEntity | undefined;
}
