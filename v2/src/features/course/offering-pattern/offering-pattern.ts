import {
  offeringOf,
  type Offering,
} from "../../../domain/course/course-cues.ts";
import type { Term } from "../../../domain/terms/term.ts";

export interface YearOfferings {
  readonly year: number;
  readonly spring: boolean;
  readonly summer: boolean;
  readonly fall: boolean;
}

export interface OfferingSummary {
  readonly years: readonly YearOfferings[];
  readonly cadence: Offering | undefined;
  readonly fallSpringOffered: number;
  readonly fallSpringTotal: number;
}

/** Summarizes when a course has run over up to the last five calendar years. */
export function summarizeOfferings(
  terms: readonly Pick<Term, "season" | "year">[],
): OfferingSummary {
  if (terms.length === 0) {
    return {
      years: [],
      cadence: undefined,
      fallSpringOffered: 0,
      fallSpringTotal: 0,
    };
  }
  const byYear = new Map<
    number,
    { spring: boolean; summer: boolean; fall: boolean }
  >();
  for (const term of terms) {
    let entry = byYear.get(term.year);
    if (entry === undefined) {
      entry = { spring: false, summer: false, fall: false };
      byYear.set(term.year, entry);
    }
    entry[term.season] = true;
  }
  const years = [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 5)
    .map(([year, seasons]) => ({ year, ...seasons }));
  const latestYear = years[0]?.year ?? 0;
  const recent = terms.filter((term) => term.year >= latestYear - 2);
  const fallSpringOffered = years.reduce(
    (sum, row) => sum + (row.spring ? 1 : 0) + (row.fall ? 1 : 0),
    0,
  );
  return {
    years,
    cadence: offeringOf(
      recent.map((term, index) => ({
        code: index,
        season: term.season,
        year: term.year,
        label: String(term.year),
      })),
    ),
    fallSpringOffered,
    fallSpringTotal: years.length * 2,
  };
}
