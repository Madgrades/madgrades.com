import type { CourseGrades } from "../../../domain/course/course.ts";
import type { InstructorOption } from "../../../domain/course/course-view.ts";
import {
  noGrades,
  sumGrades,
  type Grades,
} from "../../../domain/grades/grades.ts";
import { termFromCode } from "../../../domain/terms/term.ts";
import {
  isTermInBounds,
  type TermBounds,
} from "../../../domain/terms/timeframe.ts";

/** One instructor tile in the course page's small-multiples grid. */
export interface InstructorSummary {
  readonly id: string;
  readonly name: string;
  readonly years: { readonly first: number; readonly last: number } | undefined;
  /**
   * Distinct graded terms this instructor taught the course, over the same
   * scope as `grades`: the selected term, the timeframe or all time.
   */
  readonly termCount: number | undefined;
  /** Grade distribution for the active term, or across all terms. */
  readonly grades: Grades;
}

/**
 * Pairs the API's ordered instructor options (recent first, never by GPA)
 * with each instructor's grade distribution and distinct term count from
 * `courseGrades`. When a term is selected, each tile reflects that term's
 * sections; otherwise it shows the instructor's cumulative distribution for
 * this course. With grades loaded, the years and term count cover the same
 * terms as the grades, so a tile never pairs one semester's grades with "2015 to 2026,
 * 11 terms".
 */
export function buildInstructorSummaries(
  instructors: readonly InstructorOption[],
  courseGrades: CourseGrades | undefined,
  termCode: number | undefined,
  bounds?: TermBounds,
): readonly InstructorSummary[] {
  if (courseGrades === undefined) {
    return instructors.map((instructor) => ({
      id: instructor.id,
      name: instructor.name,
      years: instructor.years,
      termCount: undefined,
      grades: noGrades,
    }));
  }

  // A picked semester overrides the timeframe, as it does for the rest of
  // the page, so the tiles shown and their years, terms and grades share it.
  const scope: TermBounds | undefined =
    termCode === undefined ? bounds : { minCode: termCode, maxCode: termCode };
  const termsByInstructor = new Map<string, Set<number>>();
  const scopedGradesByInstructor = new Map<string, Grades[]>();
  const termGradesByInstructor = new Map<string, Grades[]>();

  for (const offering of courseGrades.offerings) {
    const inBounds = isTermInBounds(offering.termCode, scope);
    for (const section of offering.sections) {
      for (const instructorId of section.instructorIds) {
        if (inBounds) {
          let terms = termsByInstructor.get(instructorId);
          if (terms === undefined) {
            terms = new Set<number>();
            termsByInstructor.set(instructorId, terms);
          }
          terms.add(offering.termCode);

          if (scope !== undefined) {
            let scoped = scopedGradesByInstructor.get(instructorId);
            if (scoped === undefined) {
              scoped = [];
              scopedGradesByInstructor.set(instructorId, scoped);
            }
            scoped.push(section.grades);
          }
        }

        if (termCode !== undefined && offering.termCode === termCode) {
          let list = termGradesByInstructor.get(instructorId);
          if (list === undefined) {
            list = [];
            termGradesByInstructor.set(instructorId, list);
          }
          list.push(section.grades);
        }
      }
    }
  }

  const filtered =
    scope === undefined
      ? instructors
      : instructors.filter((instructor) => {
          const termSet = termsByInstructor.get(instructor.id);
          return termSet !== undefined && termSet.size > 0;
        });

  return filtered.map((instructor) => {
    const terms = [...(termsByInstructor.get(instructor.id) ?? [])];
    const termCount = terms.length > 0 ? terms.length : undefined;
    const termYears = terms
      .map((code) => termFromCode(code)?.year)
      .filter((year) => year !== undefined);
    const years =
      scope === undefined
        ? instructor.years
        : termYears.length === 0
          ? undefined
          : { first: Math.min(...termYears), last: Math.max(...termYears) };
    // When a term is selected, use only that term's sections; never fall back
    // to all-time grades if the instructor had no A to F grades in that term.
    const grades =
      termCode !== undefined
        ? sumGrades(termGradesByInstructor.get(instructor.id) ?? [])
        : scope === undefined
          ? (courseGrades.instructors.get(instructor.id) ?? noGrades)
          : sumGrades(scopedGradesByInstructor.get(instructor.id) ?? []);

    return {
      id: instructor.id,
      name: instructor.name,
      years,
      termCount,
      grades,
    };
  });
}
