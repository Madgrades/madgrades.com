import { termFromCode, type Term } from "../terms/term.ts";

/**
 * Fall 2006, the first term with a Departmental Instructional Report, the
 * source of every enrollment count (docs/DATA-HISTORY.md).
 */
export const INSTRUCTIONAL_REPORTS_FIRST_TERM_CODE = 1072;

/** A section's component and how many students enrolled in it. */
export interface SectionEnrollment {
  /** Such as `LEC`, `DIS` or `LAB`. */
  readonly component: string;
  /** Unset when the Registrar's report doesn't list a count. */
  readonly enrollment: number | undefined;
}

/** One course offering's sections in a term. */
export interface OfferingEnrollment {
  readonly termCode: number;
  readonly sections: readonly SectionEnrollment[];
}

/**
 * A fall or spring term and its students; or a gap, saying whether the
 * course wasn't offered or its report has no count. A count for a term
 * newer than the newest graded one is `soFar`: the term is in progress.
 */
export type EnrollmentPoint =
  | {
      readonly term: Term;
      readonly students: number;
      readonly soFar: boolean;
    }
  | {
      readonly term: Term;
      readonly students: undefined;
      readonly missing: "not-offered" | "no-count";
    };

/**
 * How many students took an offering. A student enrolls in one section of
 * each component (a lecture and a discussion, say), so summing every
 * section would count them once per component; the largest component's
 * sum is the number of students.
 */
export function offeringStudents(
  sections: readonly SectionEnrollment[],
): number | undefined {
  const byComponent = new Map<string, number>();
  for (const section of sections) {
    if (section.enrollment !== undefined) {
      byComponent.set(
        section.component,
        (byComponent.get(section.component) ?? 0) + section.enrollment,
      );
    }
  }
  return byComponent.size === 0 ? undefined : Math.max(...byComponent.values());
}

/** The fall or spring term after `term`. */
function nextTerm(term: Term): Term | undefined {
  // Fall 2024 (1252) is followed by Spring 2025 (1254), then Fall 2025 (1262).
  return termFromCode(term.season === "fall" ? term.code + 2 : term.code + 8);
}

/**
 * Students enrolled each fall and spring, oldest first, from the first term
 * with a count to the last, with a gap for each term between that has
 * none. Summer terms are left out: their sessions run from three to twelve
 * weeks, so their counts don't compare with fall's and spring's
 * (docs/DECISIONS.md, "Enrollment history leaves out summer"). Terms after
 * `newestGradedTermCode` are still in progress, so their counts are marked
 * as so far.
 */
export function enrollmentByTerm(
  offerings: readonly OfferingEnrollment[],
  newestGradedTermCode?: number,
): EnrollmentPoint[] {
  const byTerm = new Map<number, number>();
  const offered = new Set<number>();
  for (const offering of offerings) {
    const term = termFromCode(offering.termCode);
    if (term === undefined || term.season === "summer") {
      continue;
    }
    offered.add(term.code);
    const students = offeringStudents(offering.sections);
    if (students !== undefined) {
      // A course can have two offerings in a term, such as two numbers.
      byTerm.set(term.code, (byTerm.get(term.code) ?? 0) + students);
    }
  }
  const codes = [...byTerm.keys()].sort((a, b) => a - b);
  const first = codes[0] === undefined ? undefined : termFromCode(codes[0]);
  const last = codes.at(-1);
  const points: EnrollmentPoint[] = [];
  for (
    let term = first;
    term !== undefined && last !== undefined && term.code <= last;
    term = nextTerm(term)
  ) {
    const students = byTerm.get(term.code);
    points.push(
      students === undefined
        ? {
            term,
            students,
            missing: offered.has(term.code) ? "no-count" : "not-offered",
          }
        : {
            term,
            students,
            soFar:
              newestGradedTermCode !== undefined &&
              term.code > newestGradedTermCode,
          },
    );
  }
  return points;
}

/**
 * The points from `termCode` on, starting at the first with a count, so
 * the chart starts where GPA by term does when its reports reach back that
 * far.
 */
export function enrollmentFrom(
  points: readonly EnrollmentPoint[],
  termCode: number | undefined,
): EnrollmentPoint[] {
  const start = points.findIndex(
    (point) =>
      (termCode === undefined || point.term.code >= termCode) &&
      point.students !== undefined,
  );
  return start === -1 ? [] : points.slice(start);
}
