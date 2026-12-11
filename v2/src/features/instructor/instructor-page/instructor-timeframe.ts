import { sumGrades, type Grades } from "../../../domain/grades/grades.ts";
import {
  sumNonLetterGrades,
  type NonLetterGrades,
} from "../../../domain/grades/non-letter-grades.ts";
import type { InstructorOffering } from "../../../domain/instructor/instructor-timeline.ts";
import type {
  InstructorCourse,
  InstructorView,
} from "../../../domain/instructor/instructor-view.ts";
import type { GpaPoint } from "../../../domain/course/course-view.ts";
import type { Term } from "../../../domain/terms/term.ts";
import {
  defaultTimeframe,
  isTermInBounds,
  timeframeAvailability,
  timeframeBounds,
  type TermBounds,
  type Timeframe,
  type TimeframeAvailability,
} from "../../../domain/terms/timeframe.ts";
import type { TermSpan } from "../../course/course-page/course-timeframe.ts";

export interface InstructorTimeframeFallback {
  readonly kind: "inactive-instructor";
  readonly lastTerm: Term;
  readonly requested: Timeframe;
}

export interface ScopedInstructorData {
  readonly effectiveTimeframe: Timeframe;
  readonly effectiveBounds: TermBounds | undefined;
  readonly grades: Grades;
  readonly nonLetter: NonLetterGrades;
  readonly range: TermSpan | undefined;
  readonly courses: readonly InstructorCourse[];
  readonly offerings: readonly InstructorOffering[];
  readonly fallback: InstructorTimeframeFallback | undefined;
  readonly availability: TimeframeAvailability;
}

function spanOfTerms(terms: readonly Term[]): TermSpan | undefined {
  let first: Term | undefined;
  let last: Term | undefined;
  for (const term of terms) {
    if (first === undefined || term.code < first.code) {
      first = term;
    }
    if (last === undefined || term.code > last.code) {
      last = term;
    }
  }
  return first !== undefined && last !== undefined
    ? { first, last }
    : undefined;
}

/**
 * The first and last terms whose grades are in a GPA's sum. The API's range
 * also counts terms the instructor is scheduled for with no grade report yet,
 * which would name a term the calculation does not include.
 */
export function gradedTermSpan(
  series: readonly GpaPoint[],
): TermSpan | undefined {
  return spanOfTerms(
    series.flatMap((point) => (point.kind === "graded" ? [point.term] : [])),
  );
}

/**
 * Scopes an instructor's grades, term span, courses, and offerings to the
 * active timeframe in memory (no extra API calls), falling back to all-time
 * with a notice when the instructor has no grades in the selected window.
 */
export function scopeInstructorToTimeframe(
  view: InstructorView,
  offerings: readonly InstructorOffering[] | undefined,
  terms: ReadonlyMap<number, Term> | undefined,
  requested: Timeframe,
  anchorTermCode: number | undefined,
): ScopedInstructorData {
  const allOfferings = offerings ?? [];
  const allTimeNonLetter = sumNonLetterGrades(
    allOfferings.map((o) => o.nonLetter),
  );
  const effectiveAnchor = anchorTermCode ?? view.range?.last.code;
  const requestedBounds = timeframeBounds(requested, effectiveAnchor);
  const gradedTermCodes = [
    ...view.gpaSeries.flatMap((point) =>
      point.kind === "graded" ? [point.term.code] : [],
    ),
    ...allOfferings.flatMap((offering) =>
      offering.grades.kind === "graded" ? [offering.termCode] : [],
    ),
  ];
  const availability = timeframeAvailability(gradedTermCodes, effectiveAnchor);
  const allTimeRange = gradedTermSpan(view.gpaSeries) ?? view.range;

  if (requestedBounds === undefined) {
    return {
      effectiveTimeframe: defaultTimeframe,
      effectiveBounds: undefined,
      grades: view.grades,
      nonLetter: allTimeNonLetter,
      range: allTimeRange,
      courses: view.courses,
      offerings: allOfferings,
      fallback: undefined,
      availability,
    };
  }

  const scopedSeriesPoints = view.gpaSeries.filter(
    (point) =>
      point.kind === "graded" &&
      isTermInBounds(point.term.code, requestedBounds),
  );
  const scopedOfferings = allOfferings.filter((o) =>
    isTermInBounds(o.termCode, requestedBounds),
  );

  const scopedGrades: Grades =
    scopedSeriesPoints.length > 0
      ? sumGrades(
          scopedSeriesPoints.map((point) =>
            point.kind === "graded"
              ? { kind: "graded" as const, counts: point.counts }
              : { kind: "none" as const },
          ),
        )
      : sumGrades(scopedOfferings.map((o) => o.grades));

  const scopedTerms: Term[] =
    scopedSeriesPoints.length > 0
      ? scopedSeriesPoints.map((p) => p.term)
      : scopedOfferings.flatMap((o) => {
          const term = terms?.get(o.termCode);
          return term === undefined ? [] : [term];
        });
  const scopedRange = spanOfTerms(scopedTerms);

  if (scopedGrades.kind !== "graded" || scopedRange === undefined) {
    return {
      effectiveTimeframe: defaultTimeframe,
      effectiveBounds: undefined,
      grades: view.grades,
      nonLetter: allTimeNonLetter,
      range: allTimeRange,
      courses: view.courses,
      offerings: allOfferings,
      fallback:
        allTimeRange === undefined
          ? undefined
          : {
              kind: "inactive-instructor",
              lastTerm: allTimeRange.last,
              requested,
            },
      availability,
    };
  }

  let scopedCourses: readonly InstructorCourse[] = view.courses;
  if (allOfferings.length > 0) {
    const byCourse = new Map<string, InstructorOffering[]>();
    for (const offering of scopedOfferings) {
      const list = byCourse.get(offering.courseId);
      if (list === undefined) {
        byCourse.set(offering.courseId, [offering]);
      } else {
        list.push(offering);
      }
    }
    const filtered: InstructorCourse[] = [];
    for (const entry of view.courses) {
      const courseOfferings = byCourse.get(entry.course.id);
      if (courseOfferings === undefined || courseOfferings.length === 0) {
        continue;
      }
      const years = courseOfferings
        .map((o) => terms?.get(o.termCode)?.year)
        .filter((y): y is number => y !== undefined);
      const firstYear =
        years.length > 0 ? Math.min(...years) : entry.years.first;
      const lastYear = years.length > 0 ? Math.max(...years) : entry.years.last;
      filtered.push({
        course: entry.course,
        grades: sumGrades(courseOfferings.map((o) => o.grades)),
        years: { first: firstYear, last: lastYear },
      });
    }
    scopedCourses = filtered;
  }

  return {
    effectiveTimeframe: requested,
    effectiveBounds: requestedBounds,
    grades: scopedGrades,
    nonLetter: sumNonLetterGrades(scopedOfferings.map((o) => o.nonLetter)),
    range: scopedRange,
    courses: scopedCourses,
    offerings: scopedOfferings,
    fallback: undefined,
    availability,
  };
}
