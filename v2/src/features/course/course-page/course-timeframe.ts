import type { CourseGrades } from "../../../domain/course/course.ts";
import type {
  CourseSelection,
  CourseView,
  GpaPoint,
  InstructorOption,
  TermOption,
} from "../../../domain/course/course-view.ts";
import {
  gpaOf,
  sumGrades,
  type Grades,
} from "../../../domain/grades/grades.ts";
import {
  noNonLetterGrades,
  sumNonLetterGrades,
  type NonLetterGrades,
} from "../../../domain/grades/non-letter-grades.ts";
import type { Term } from "../../../domain/terms/term.ts";
import {
  defaultTimeframe,
  gpaDriftThreshold,
  isTermInBounds,
  timeframeBounds,
  type TermBounds,
  type Timeframe,
  type TimeframeAvailability,
} from "../../../domain/terms/timeframe.ts";
import { cumulativeTermRange } from "./course-labels.ts";

export interface TermSpan {
  readonly first: Term;
  readonly last: Term;
}

export type TimeframeFallback =
  | {
      readonly kind: "retired-course";
      readonly lastTerm: Term;
      readonly requested: Timeframe;
    }
  | {
      readonly kind: "instructor-empty";
      readonly instructorName: string;
      readonly requested: Timeframe;
    };

export interface ScopedCourseData {
  readonly effectiveTimeframe: Timeframe;
  readonly effectiveBounds: TermBounds | undefined;
  readonly cumulative: Grades;
  readonly cumulativeNonLetter: NonLetterGrades;
  readonly cumulativeRange: TermSpan | undefined;
  readonly grades: Grades;
  readonly nonLetter: NonLetterGrades;
  readonly selectionRange: TermSpan | undefined;
  readonly fallback: TimeframeFallback | undefined;
  readonly driftHint: { readonly fiveYearGpa: number } | undefined;
  /** All graded terms for the course, oldest first, for Custom range pickers. */
  readonly gradedTerms: readonly Term[];
  /** Whether 5y and 10y presets have graded data for this course. */
  readonly availability: TimeframeAvailability;
}

function gradedPoints(series: readonly GpaPoint[]): readonly {
  readonly term: Term;
  readonly grades: Grades;
}[] {
  return series.flatMap((point) =>
    point.kind === "graded"
      ? [
          {
            term: point.term,
            grades: { kind: "graded" as const, counts: point.counts },
          },
        ]
      : [],
  );
}

function spanFromPoints(
  points: readonly { readonly term: Term }[],
  bounds: TermBounds | undefined,
): TermSpan | undefined {
  let first: Term | undefined;
  let last: Term | undefined;
  for (const { term } of points) {
    if (!isTermInBounds(term.code, bounds)) {
      continue;
    }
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

function courseGradesInBounds(
  courseGrades: CourseGrades | undefined,
  cumulativePoints: readonly { readonly term: Term; readonly grades: Grades }[],
  bounds: TermBounds | undefined,
): Grades {
  if (courseGrades !== undefined) {
    return sumGrades(
      courseGrades.offerings
        .filter((o) => isTermInBounds(o.termCode, bounds))
        .map((o) => o.grades),
    );
  }
  return sumGrades(
    cumulativePoints
      .filter((p) => isTermInBounds(p.term.code, bounds))
      .map((p) => p.grades),
  );
}

function instructorGradesInBounds(
  instructorId: string,
  courseGrades: CourseGrades | undefined,
  selectionPoints: readonly { readonly term: Term; readonly grades: Grades }[],
  bounds: TermBounds | undefined,
): Grades {
  if (courseGrades !== undefined) {
    const sections: Grades[] = [];
    for (const offering of courseGrades.offerings) {
      if (!isTermInBounds(offering.termCode, bounds)) {
        continue;
      }
      for (const section of offering.sections) {
        if (section.instructorIds.includes(instructorId)) {
          sections.push(section.grades);
        }
      }
    }
    return sumGrades(sections);
  }
  return sumGrades(
    selectionPoints
      .filter((p) => isTermInBounds(p.term.code, bounds))
      .map((p) => p.grades),
  );
}

function courseNonLetterInBounds(
  courseGrades: CourseGrades | undefined,
  bounds: TermBounds | undefined,
): NonLetterGrades {
  if (courseGrades === undefined) {
    return noNonLetterGrades;
  }
  if (bounds === undefined) {
    return (
      courseGrades.totalNonLetter ??
      sumNonLetterGrades(courseGrades.offerings.map((o) => o.nonLetter))
    );
  }
  return sumNonLetterGrades(
    courseGrades.offerings
      .filter((o) => isTermInBounds(o.termCode, bounds))
      .map((o) => o.nonLetter),
  );
}

function selectionNonLetterInBounds(
  selection: CourseSelection,
  courseGrades: CourseGrades | undefined,
  bounds: TermBounds | undefined,
): NonLetterGrades {
  if (courseGrades === undefined) {
    return noNonLetterGrades;
  }
  if (selection.termCode !== undefined) {
    const termOfferings = courseGrades.offerings.filter(
      (o) => o.termCode === selection.termCode,
    );
    if (selection.instructorId !== undefined) {
      const instructorId = selection.instructorId;
      return sumNonLetterGrades(
        termOfferings.flatMap((o) =>
          o.sections
            .filter((s) => s.instructorIds.includes(instructorId))
            .map((s) => s.nonLetter),
        ),
      );
    }
    return sumNonLetterGrades(termOfferings.map((o) => o.nonLetter));
  }
  if (selection.instructorId !== undefined) {
    const instructorId = selection.instructorId;
    return sumNonLetterGrades(
      courseGrades.offerings
        .filter((o) => isTermInBounds(o.termCode, bounds))
        .flatMap((o) =>
          o.sections
            .filter((s) => s.instructorIds.includes(instructorId))
            .map((s) => s.nonLetter),
        ),
    );
  }
  return courseNonLetterInBounds(courseGrades, bounds);
}

/**
 * Computes timeframe-scoped cumulative grades, selection grades, span labels,
 * automatic all-time fallback for retired courses or inactive instructors, and
 * the quiet 5-year GPA drift hint when viewing all-time data.
 */
export function scopeCourseToTimeframe(
  view: CourseView,
  courseGrades: CourseGrades | undefined,
  requested: Timeframe,
  anchorTermCode: number | undefined,
): ScopedCourseData {
  const baseSeries =
    view.cumulativeGpaSeries.length > 0
      ? view.cumulativeGpaSeries
      : view.gpaSeries;
  const cumulativePoints = gradedPoints(baseSeries);
  const selectionPoints = gradedPoints(view.gpaSeries);
  const gradedTerms = cumulativePoints
    .map((p) => p.term)
    .sort((a, b) => a.code - b.code);

  const allTimeRange = cumulativeTermRange(view);
  const effectiveAnchor = anchorTermCode ?? allTimeRange?.last.code;
  const requestedBounds = timeframeBounds(requested, effectiveAnchor);

  const hasWindowGrades = (preset: "5y" | "10y"): boolean => {
    const bounds = timeframeBounds({ kind: "preset", preset }, effectiveAnchor);
    if (bounds === undefined) {
      return true;
    }
    const g = courseGradesInBounds(courseGrades, cumulativePoints, bounds);
    const span = spanFromPoints(cumulativePoints, bounds);
    if (g.kind === "graded" && span !== undefined) {
      return true;
    }
    return courseNonLetterInBounds(courseGrades, bounds).kind === "some";
  };
  const availability: TimeframeAvailability = {
    has5y: hasWindowGrades("5y"),
    has10y: hasWindowGrades("10y"),
  };

  // Quiet drift hint when on All time: compare all-time GPA vs last 5 yrs GPA.
  const computeDriftHint = (): { readonly fiveYearGpa: number } | undefined => {
    if (
      view.cumulative.kind !== "graded" ||
      view.selection.termCode !== undefined
    ) {
      return undefined;
    }
    const fiveYearBounds = timeframeBounds(
      { kind: "preset", preset: "5y" },
      effectiveAnchor,
    );
    if (fiveYearBounds === undefined) {
      return undefined;
    }
    const fiveYearGrades = courseGradesInBounds(
      courseGrades,
      cumulativePoints,
      fiveYearBounds,
    );
    if (fiveYearGrades.kind !== "graded") {
      return undefined;
    }
    const allTimeGpa = gpaOf(view.cumulative.counts);
    const fiveYearGpa = gpaOf(fiveYearGrades.counts);
    return Math.abs(fiveYearGpa - allTimeGpa) >= gpaDriftThreshold
      ? { fiveYearGpa }
      : undefined;
  };

  const allTimeCumulativeNonLetter = courseNonLetterInBounds(
    courseGrades,
    undefined,
  );
  const allTimeSelectionNonLetter = selectionNonLetterInBounds(
    view.selection,
    courseGrades,
    undefined,
  );

  if (requestedBounds === undefined) {
    return {
      effectiveTimeframe: defaultTimeframe,
      effectiveBounds: undefined,
      cumulative: view.cumulative,
      cumulativeNonLetter: allTimeCumulativeNonLetter,
      cumulativeRange: allTimeRange,
      grades: view.grades,
      nonLetter: allTimeSelectionNonLetter,
      selectionRange: view.range,
      fallback: undefined,
      driftHint: computeDriftHint(),
      gradedTerms,
      availability,
    };
  }

  const scopedCumulative = courseGradesInBounds(
    courseGrades,
    cumulativePoints,
    requestedBounds,
  );
  const scopedCumulativeNonLetter = courseNonLetterInBounds(
    courseGrades,
    requestedBounds,
  );
  const scopedCumulativeRange = spanFromPoints(
    cumulativePoints,
    requestedBounds,
  );

  // Retired / dormant course: 0 graded terms in the requested window.
  if (
    (scopedCumulative.kind !== "graded" ||
      scopedCumulativeRange === undefined) &&
    scopedCumulativeNonLetter.kind !== "some"
  ) {
    return {
      effectiveTimeframe: defaultTimeframe,
      effectiveBounds: undefined,
      cumulative: view.cumulative,
      cumulativeNonLetter: allTimeCumulativeNonLetter,
      cumulativeRange: allTimeRange,
      grades: view.grades,
      nonLetter: allTimeSelectionNonLetter,
      selectionRange: view.range,
      fallback:
        allTimeRange === undefined
          ? undefined
          : {
              kind: "retired-course",
              lastTerm: allTimeRange.last,
              requested,
            },
      driftHint: undefined,
      gradedTerms,
      availability,
    };
  }

  // Specific semester selected: keep that semester's grades beside the scoped cumulative.
  if (view.selection.termCode !== undefined) {
    return {
      effectiveTimeframe: requested,
      effectiveBounds: requestedBounds,
      cumulative: scopedCumulative,
      cumulativeNonLetter: scopedCumulativeNonLetter,
      cumulativeRange: scopedCumulativeRange,
      grades: view.grades,
      nonLetter: selectionNonLetterInBounds(
        view.selection,
        courseGrades,
        requestedBounds,
      ),
      selectionRange: view.range,
      fallback: undefined,
      driftHint: undefined,
      gradedTerms,
      availability,
    };
  }

  // Instructor selected (no specific semester): scope instructor's grades too.
  if (view.selection.instructorId !== undefined) {
    const scopedInstructor = instructorGradesInBounds(
      view.selection.instructorId,
      courseGrades,
      selectionPoints,
      requestedBounds,
    );
    const scopedInstructorNonLetter = selectionNonLetterInBounds(
      view.selection,
      courseGrades,
      requestedBounds,
    );
    const scopedInstructorRange = spanFromPoints(
      selectionPoints,
      requestedBounds,
    );

    if (
      (scopedInstructor.kind !== "graded" ||
        scopedInstructorRange === undefined) &&
      scopedInstructorNonLetter.kind !== "some"
    ) {
      const instructorName =
        view.instructorOptions.find((i) => i.id === view.selection.instructorId)
          ?.name ?? view.selection.instructorId;
      return {
        effectiveTimeframe: defaultTimeframe,
        effectiveBounds: undefined,
        cumulative: view.cumulative,
        cumulativeNonLetter: allTimeCumulativeNonLetter,
        cumulativeRange: allTimeRange,
        grades: view.grades,
        nonLetter: allTimeSelectionNonLetter,
        selectionRange: view.range,
        fallback: {
          kind: "instructor-empty",
          instructorName,
          requested,
        },
        driftHint: undefined,
        gradedTerms,
        availability,
      };
    }

    return {
      effectiveTimeframe: requested,
      effectiveBounds: requestedBounds,
      cumulative: scopedCumulative,
      cumulativeNonLetter: scopedCumulativeNonLetter,
      cumulativeRange: scopedCumulativeRange,
      grades: scopedInstructor,
      nonLetter: scopedInstructorNonLetter,
      selectionRange: scopedInstructorRange,
      fallback: undefined,
      driftHint: undefined,
      gradedTerms,
      availability,
    };
  }

  // Course-wide scoped view (no instructor, no single term).
  return {
    effectiveTimeframe: requested,
    effectiveBounds: requestedBounds,
    cumulative: scopedCumulative,
    cumulativeNonLetter: scopedCumulativeNonLetter,
    cumulativeRange: scopedCumulativeRange,
    grades: scopedCumulative,
    nonLetter: scopedCumulativeNonLetter,
    selectionRange: scopedCumulativeRange,
    fallback: undefined,
    driftHint: undefined,
    gradedTerms,
    availability,
  };
}

/** The pickers' options, each with the GPA its pick would show. */
export interface PickerOptions {
  readonly instructors: readonly InstructorOption[];
  readonly terms: readonly TermOption[];
}

/**
 * Gives each picker option the GPA the page's headline shows once it is
 * picked (#590): an instructor's within the active term or timeframe, and a
 * term's for the active instructor. The API's option GPAs are all-time and
 * course-wide, so they only stand where that is the scope. An instructor
 * without grades in the timeframe gets no note rather than an all-time one.
 */
export function scopePickerOptions(
  view: CourseView,
  courseGrades: CourseGrades | undefined,
  bounds: TermBounds | undefined,
): PickerOptions {
  const selectionPoints = gradedPoints(view.gpaSeries);
  const gpaIn = (grades: Grades) =>
    grades.kind === "graded" ? gpaOf(grades.counts) : undefined;
  const { termCode } = view.selection;
  const instructorBounds =
    termCode === undefined ? bounds : { minCode: termCode, maxCode: termCode };
  const instructors = view.instructorOptions.map((instructor) =>
    instructorBounds === undefined
      ? instructor
      : {
          ...instructor,
          gpa: gpaIn(
            instructorGradesInBounds(
              instructor.id,
              courseGrades,
              instructor.id === view.selection.instructorId
                ? selectionPoints
                : [],
              instructorBounds,
            ),
          ),
        },
  );
  // The selection's own series holds each term's grades for the picked
  // instructor, or the whole course's without one.
  const terms = view.termOptions.map((term) => ({
    ...term,
    gpa: gpaIn(
      sumGrades(
        selectionPoints
          .filter((point) => point.term.code === term.code)
          .map((point) => point.grades),
      ),
    ),
  }));
  return { instructors, terms };
}
