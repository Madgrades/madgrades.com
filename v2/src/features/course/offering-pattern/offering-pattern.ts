import {
  offeringOf,
  type Offering,
} from "../../../domain/course/course-cues.ts";
import type { Term } from "../../../domain/terms/term.ts";

export type OfferingCell =
  | { readonly status: "offered"; readonly code?: number | undefined }
  | { readonly status: "not-offered" }
  | { readonly status: "missing" };

export interface YearOfferings {
  readonly year: number;
  readonly spring: OfferingCell;
  readonly summer: OfferingCell;
  readonly fall: OfferingCell;
}

export interface OfferingSummary {
  readonly years: readonly YearOfferings[];
  readonly cadence: Offering | undefined;
  readonly lastTerm: Pick<Term, "season" | "year"> | undefined;
  readonly hasMissingData: boolean;
}

export type OfferingTermInput = Pick<Term, "season" | "year"> & {
  readonly code?: number | undefined;
};

type Season = Term["season"];

function cellFor(
  offered: boolean,
  code: number | undefined,
  knownSet: ReadonlySet<string> | undefined,
  year: number,
  season: Season,
): OfferingCell {
  if (offered) {
    return code === undefined
      ? { status: "offered" }
      : { status: "offered", code };
  }
  if (knownSet !== undefined && !knownSet.has(`${String(year)}:${season}`)) {
    return { status: "missing" };
  }
  return { status: "not-offered" };
}

/**
 * Summarizes when a course has run over up to the last five calendar years.
 * When `currentYear` is supplied, the 3-year cadence window is anchored to
 * that catalog year so dormant courses omit the cadence label instead of
 * claiming an outdated pattern. When `knownTerms` is supplied, unoffered
 * cells whose term is absent from the dataset are marked `missing` rather
 * than `not-offered`.
 */
export function summarizeOfferings(
  terms: readonly OfferingTermInput[],
  currentYear?: number,
  knownTerms?: readonly Pick<Term, "season" | "year">[],
): OfferingSummary {
  if (terms.length === 0) {
    return {
      years: [],
      cadence: undefined,
      lastTerm: undefined,
      hasMissingData: false,
    };
  }
  const knownSet =
    knownTerms === undefined
      ? undefined
      : new Set(
          knownTerms.map((term) => `${String(term.year)}:${term.season}`),
        );
  const byYear = new Map<
    number,
    {
      spring: boolean;
      summer: boolean;
      fall: boolean;
      springCode?: number | undefined;
      summerCode?: number | undefined;
      fallCode?: number | undefined;
    }
  >();
  for (const term of terms) {
    let entry = byYear.get(term.year);
    if (entry === undefined) {
      entry = { spring: false, summer: false, fall: false };
      byYear.set(term.year, entry);
    }
    entry[term.season] = true;
    if (term.code !== undefined) {
      if (term.season === "spring") entry.springCode = term.code;
      if (term.season === "summer") entry.summerCode = term.code;
      if (term.season === "fall") entry.fallCode = term.code;
    }
  }
  const sortedYears = [...byYear.entries()].sort((a, b) => b[0] - a[0]);
  const years: YearOfferings[] = sortedYears
    .slice(0, 5)
    .map(([year, seasons]) => ({
      year,
      spring: cellFor(
        seasons.spring,
        seasons.springCode,
        knownSet,
        year,
        "spring",
      ),
      summer: cellFor(
        seasons.summer,
        seasons.summerCode,
        knownSet,
        year,
        "summer",
      ),
      fall: cellFor(seasons.fall, seasons.fallCode, knownSet, year, "fall"),
    }));
  const hasMissingData = years.some(
    (row) =>
      row.spring.status === "missing" ||
      row.summer.status === "missing" ||
      row.fall.status === "missing",
  );
  const latestYear = years[0]?.year ?? 0;
  const anchorYear =
    currentYear === undefined ? latestYear : Math.max(currentYear, latestYear);
  const windowStart = anchorYear - 2;
  const recent: Term[] = [];
  for (const [year, seasons] of sortedYears) {
    if (year < windowStart) {
      break;
    }
    if (seasons.spring) {
      recent.push({
        code: seasons.springCode ?? 0,
        season: "spring",
        year,
        label: String(year),
      });
    }
    if (seasons.summer) {
      recent.push({
        code: seasons.summerCode ?? 0,
        season: "summer",
        year,
        label: String(year),
      });
    }
    if (seasons.fall) {
      recent.push({
        code: seasons.fallCode ?? 0,
        season: "fall",
        year,
        label: String(year),
      });
    }
  }
  const newest = sortedYears[0];
  const lastTerm: Pick<Term, "season" | "year"> | undefined =
    newest === undefined
      ? undefined
      : {
          year: newest[0],
          season: newest[1].fall
            ? "fall"
            : newest[1].summer
              ? "summer"
              : "spring",
        };
  return {
    years,
    cadence: offeringOf(recent),
    lastTerm,
    hasMissingData,
  };
}
