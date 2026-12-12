import { termFromCode, type Term } from "../terms/term.ts";
import type { TermCitation } from "./term-citations.ts";
import {
  instructionalReportCsvHref,
  instructionalReportHref,
} from "./term-source.ts";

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

/** A fall or spring term and its students, or undefined for a gap. */
export interface EnrollmentPoint {
  readonly term: Term;
  readonly students: number | undefined;
}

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
 * with a count to the last, with undefined for the terms between that have
 * none. Summer terms are left out: their sessions run from three to twelve
 * weeks, so their counts don't compare with fall's and spring's
 * (docs/DECISIONS.md, "Enrollment history leaves out summer").
 */
export function enrollmentByTerm(
  offerings: readonly OfferingEnrollment[],
): EnrollmentPoint[] {
  const byTerm = new Map<number, number>();
  for (const offering of offerings) {
    const term = termFromCode(offering.termCode);
    const students = offeringStudents(offering.sections);
    if (
      term === undefined ||
      term.season === "summer" ||
      students === undefined
    ) {
      continue;
    }
    // A course can have two offerings in a term, such as two numbers.
    byTerm.set(term.code, (byTerm.get(term.code) ?? 0) + students);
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
    points.push({ term, students: byTerm.get(term.code) });
  }
  return points;
}

/**
 * Newest-first citations of the Departmental Instructional Report behind
 * each term with a count, in the same rows the grade charts cite their
 * grade reports with. Each row can report a data issue. No page or CSV
 * lines yet: the API doesn't carry where a course sits in the report.
 */
export function enrollmentCitations(
  terms: readonly { readonly point: EnrollmentPoint; readonly label: string }[],
): TermCitation[] {
  return terms
    .flatMap(({ point, label }) => {
      if (point.students === undefined) {
        return [];
      }
      const pdfHref = instructionalReportHref(point.term.code);
      const csvHref = instructionalReportCsvHref(point.term.code);
      return [
        {
          termCode: point.term.code,
          termLabel: label,
          highlighted: false,
          pdfHref,
          csvHref,
          report: { termLabel: label, pdfHref, csvHref },
        },
      ];
    })
    .sort((a, b) => b.termCode - a.termCode);
}
