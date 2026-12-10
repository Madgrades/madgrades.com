import { sumGrades, type Grades } from "../../../domain/grades/grades.ts";
import {
  noNonLetterGrades,
  sumNonLetterGrades,
  type NonLetterGrades,
} from "../../../domain/grades/non-letter-grades.ts";
import type { SubjectView } from "../../../domain/subject/subject-view.ts";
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

export interface SubjectTimeframeFallback {
  readonly kind: "dormant-subject";
  readonly lastTerm: Term;
  readonly requested: Timeframe;
}

export interface ScopedSubjectData {
  readonly effectiveTimeframe: Timeframe;
  readonly effectiveBounds: TermBounds | undefined;
  readonly grades: Grades;
  readonly nonLetter: NonLetterGrades;
  readonly range: TermSpan | undefined;
  readonly fallback: SubjectTimeframeFallback | undefined;
  readonly availability: TimeframeAvailability;
}

/**
 * Scopes a subject's cumulative grades and term span to the active timeframe
 * in memory using its per-term `gpaSeries`, falling back to all time when the
 * subject has no grades in the selected window.
 */
export function scopeSubjectToTimeframe(
  view: SubjectView,
  requested: Timeframe,
  anchorTermCode: number | undefined,
): ScopedSubjectData {
  const allTimeNonLetter = sumNonLetterGrades(
    view.courseRows.map((row) => row.nonLetter),
  );
  const effectiveAnchor = anchorTermCode ?? view.range?.last.code;
  const requestedBounds = timeframeBounds(requested, effectiveAnchor);
  const gradedTermCodes = view.gpaSeries.flatMap((point) =>
    point.kind === "graded" ? [point.term.code] : [],
  );
  const availability = timeframeAvailability(gradedTermCodes, effectiveAnchor);

  if (requestedBounds === undefined) {
    return {
      effectiveTimeframe: defaultTimeframe,
      effectiveBounds: undefined,
      grades: view.grades,
      nonLetter: allTimeNonLetter,
      range: view.range,
      fallback: undefined,
      availability,
    };
  }

  let first: Term | undefined;
  let last: Term | undefined;
  const matchedGrades: Grades[] = [];

  for (const point of view.gpaSeries) {
    if (
      point.kind !== "graded" ||
      !isTermInBounds(point.term.code, requestedBounds)
    ) {
      continue;
    }
    matchedGrades.push({ kind: "graded", counts: point.counts });
    if (first === undefined || point.term.code < first.code) {
      first = point.term;
    }
    if (last === undefined || point.term.code > last.code) {
      last = point.term;
    }
  }

  const scopedGrades = sumGrades(matchedGrades);
  const scopedRange =
    first !== undefined && last !== undefined ? { first, last } : undefined;

  if (scopedGrades.kind !== "graded" || scopedRange === undefined) {
    return {
      effectiveTimeframe: defaultTimeframe,
      effectiveBounds: undefined,
      grades: view.grades,
      nonLetter: allTimeNonLetter,
      range: view.range,
      fallback:
        view.range === undefined
          ? undefined
          : {
              kind: "dormant-subject",
              lastTerm: view.range.last,
              requested,
            },
      availability,
    };
  }

  return {
    effectiveTimeframe: requested,
    effectiveBounds: requestedBounds,
    grades: scopedGrades,
    // Subject per-term gpaSeries only carries A to F counts; omit non-letter
    // counts when scoped so all-time totals are never shown under a window.
    nonLetter: noNonLetterGrades,
    range: scopedRange,
    fallback: undefined,
    availability,
  };
}
