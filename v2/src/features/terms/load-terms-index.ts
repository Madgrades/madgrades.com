import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import { byCode, type Term } from "../../domain/terms/term.ts";
import {
  academicYearLabel,
  academicYearStart,
  termPath,
  termSlug,
} from "../../domain/terms/term-slug.ts";

/**
 * Whether grades have been released for a term, are pending after finals,
 * or will never be published (UW-Madison does not publish summer grade reports).
 */
export type TermStatus = "graded" | "upcoming" | "directory-only";

/** Classifies a term's grade status from its season and the newest graded term code. */
export function classifyTermStatus(
  term: Term,
  newestGradedCode: number | undefined,
): TermStatus {
  if (term.season === "summer") {
    return "directory-only";
  }
  if (newestGradedCode !== undefined && term.code <= newestGradedCode) {
    return "graded";
  }
  return "upcoming";
}

/** One term entry on the `/terms` almanac index. */
export interface TermIndexEntry {
  readonly term: Term;
  readonly slug: string;
  readonly href: string;
  readonly status: TermStatus;
}

/** One UW-Madison academic year (Fall YYYY, Spring YYYY+1, Summer YYYY+1). */
export interface AcademicYearGroup {
  readonly startYear: number;
  readonly label: string;
  readonly decade: number;
  readonly terms: readonly TermIndexEntry[];
}

/** Everything the `/terms` almanac page renders. */
export interface TermsIndex {
  readonly upcoming: readonly TermIndexEntry[];
  readonly years: readonly AcademicYearGroup[];
  readonly decades: readonly number[];
  readonly total: number;
  readonly gradedCount: number;
  readonly firstTerm: Term | undefined;
  readonly newestGraded: Term | undefined;
}

/** Builds the `/terms` almanac index from the API's term list. */
export async function loadTermsIndex(
  api: Pick<VisitorApi, "terms">,
  newestGradedCode: number | undefined,
): Promise<TermsIndex> {
  const termsMap = await api.terms();
  const ordered = [...termsMap.values()].sort((a, b) => byCode(b, a));

  const upcoming: TermIndexEntry[] = [];
  const byYear = new Map<number, TermIndexEntry[]>();
  let gradedCount = 0;

  for (const term of ordered) {
    const status = classifyTermStatus(term, newestGradedCode);
    const entry: TermIndexEntry = {
      term,
      slug: termSlug(term),
      href: termPath(term),
      status,
    };
    const isUpcomingWindow =
      newestGradedCode === undefined || term.code > newestGradedCode;
    if (isUpcomingWindow) {
      upcoming.push(entry);
    } else {
      if (status === "graded") {
        gradedCount += 1;
      }
      const startYear = academicYearStart(term);
      const bucket = byYear.get(startYear);
      if (bucket === undefined) {
        byYear.set(startYear, [entry]);
      } else {
        bucket.push(entry);
      }
    }
  }

  const years: AcademicYearGroup[] = [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([startYear, terms]) => ({
      startYear,
      label: academicYearLabel(startYear),
      decade: Math.floor(startYear / 10) * 10,
      // Academic years stay newest-first vertically, while semesters within
      // each year read chronologically left to right (Fall -> Spring -> Summer).
      terms: [...terms].sort((a, b) => byCode(a.term, b.term)),
    }));

  const decades: number[] = [];
  for (const group of years) {
    if (!decades.includes(group.decade)) {
      decades.push(group.decade);
    }
  }

  const firstTerm = ordered.at(-1);
  const newestGraded =
    newestGradedCode === undefined ? undefined : termsMap.get(newestGradedCode);

  return {
    upcoming,
    years,
    decades,
    total: ordered.length,
    gradedCount,
    firstTerm,
    newestGraded,
  };
}
