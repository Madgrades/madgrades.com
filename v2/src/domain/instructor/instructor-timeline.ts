import type { Grades } from "../grades/grades.ts";
import type { NonLetterGrades } from "../grades/non-letter-grades.ts";
import type { Term } from "../terms/term.ts";
import type { InstructorCourse } from "./instructor-view.ts";

/** One course offering an instructor taught, from GetInstructorGrades. */
export interface InstructorOffering {
  readonly courseId: string;
  readonly termCode: number;
  readonly sectionCount: number;
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
}

/** One filled cell in an instructor's teaching timeline. */
export interface TimelineCell {
  readonly term: Term;
  readonly sectionCount: number;
}

/** One course row in the timeline grid. */
export interface TimelineRow {
  readonly course: InstructorCourse;
  readonly cells: ReadonlyMap<number, TimelineCell>;
}

/** Term-by-course grid of an instructor's teaching history. */
export interface InstructorTimeline {
  /** Terms where the instructor taught at least one course, newest first. */
  readonly terms: readonly Term[];
  /** Courses that appear in at least one term, preserving course order. */
  readonly rows: readonly TimelineRow[];
}

/**
 * Extracts the course ID from a course offering resource name such as
 * `courses/<course-id>/offerings/<offering-id>`.
 */
export function courseIdFromOfferingName(name: string): string | undefined {
  const match = /^courses\/([^/]+)\/offerings\//.exec(name);
  return match?.[1];
}

/**
 * Builds the term-by-course timeline grid from an instructor's courses and
 * offerings. Terms are ordered newest first so recent teaching is visible
 * immediately without horizontal scrolling on phones.
 */
export function buildInstructorTimeline(
  courses: readonly InstructorCourse[],
  offerings: readonly InstructorOffering[],
  termsByCode: ReadonlyMap<number, Term>,
): InstructorTimeline {
  const byCourse = new Map<string, Map<number, TimelineCell>>();
  const usedTerms = new Map<number, Term>();

  for (const offering of offerings) {
    const term = termsByCode.get(offering.termCode);
    if (term === undefined) {
      continue;
    }
    let cells = byCourse.get(offering.courseId);
    if (cells === undefined) {
      cells = new Map<number, TimelineCell>();
      byCourse.set(offering.courseId, cells);
    }
    const existing = cells.get(offering.termCode);
    const count = Math.max(1, offering.sectionCount);
    cells.set(offering.termCode, {
      term,
      sectionCount: (existing?.sectionCount ?? 0) + count,
    });
    usedTerms.set(term.code, term);
  }

  const rows: TimelineRow[] = [];
  for (const course of courses) {
    const cells = byCourse.get(course.course.id);
    if (cells !== undefined && cells.size > 0) {
      rows.push({ course, cells });
    }
  }

  // Only keep terms that appear in at least one rendered course row.
  const activeTermCodes = new Set<number>();
  for (const row of rows) {
    for (const code of row.cells.keys()) {
      activeTermCodes.add(code);
    }
  }

  const terms = [...usedTerms.values()]
    .filter((term) => activeTermCodes.has(term.code))
    .sort((a, b) => b.code - a.code);

  return { terms, rows };
}
