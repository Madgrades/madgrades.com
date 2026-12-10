import type { CourseGrades } from "../../../domain/course/course.ts";
import type { InstructorOption } from "../../../domain/course/course-view.ts";
import { noGrades, sumGrades, type Grades } from "../../../domain/grades/grades.ts";

/** One instructor tile in the course page's small-multiples grid. */
export interface InstructorSummary {
  readonly id: string;
  readonly name: string;
  readonly years: { readonly first: number; readonly last: number } | undefined;
  /** Distinct graded terms this instructor taught the course. */
  readonly termCount: number | undefined;
  /** Grade distribution for the active term, or across all terms. */
  readonly grades: Grades;
}

/**
 * Pairs the API's ordered instructor options (recent first, never by GPA)
 * with each instructor's grade distribution and distinct term count from
 * `courseGrades`. When a term is selected, each tile reflects that term's
 * sections; otherwise it shows the instructor's cumulative distribution for
 * this course.
 */
export function buildInstructorSummaries(
  instructors: readonly InstructorOption[],
  courseGrades: CourseGrades | undefined,
  termCode: number | undefined,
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

  const termsByInstructor = new Map<string, Set<number>>();
  const termGradesByInstructor = new Map<string, Grades[]>();

  for (const offering of courseGrades.offerings) {
    for (const section of offering.sections) {
      for (const instructorId of section.instructorIds) {
        let terms = termsByInstructor.get(instructorId);
        if (terms === undefined) {
          terms = new Set<number>();
          termsByInstructor.set(instructorId, terms);
        }
        terms.add(offering.termCode);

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

  return instructors.map((instructor) => {
    const termSet = termsByInstructor.get(instructor.id);
    const termCount =
      termSet !== undefined && termSet.size > 0 ? termSet.size : undefined;
    // When a term is selected, use only that term's sections; never fall back
    // to all-time grades if the instructor had no A to F grades in that term.
    const grades =
      termCode !== undefined
        ? sumGrades(termGradesByInstructor.get(instructor.id) ?? [])
        : (courseGrades.instructors.get(instructor.id) ?? noGrades);

    return {
      id: instructor.id,
      name: instructor.name,
      years: instructor.years,
      termCount,
      grades,
    };
  });
}
