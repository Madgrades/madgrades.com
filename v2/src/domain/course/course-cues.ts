import type { Grades } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";

/**
 * What a course's search or explore row shows to help confirm it is the
 * right course, rather than ranking it by GPA: the shape of its grades,
 * when it runs and how big it is.
 */
export interface CourseCues {
  /** Every term's A to F grades together. */
  readonly grades: Grades;
  /** The newest term it was offered in. */
  readonly lastTerm: Term | undefined;
  /** The terms it was offered in during the data's last 3 years. */
  readonly recentTerms: readonly Term[];
  /** A to F grades a year over the 3 years up to the newest graded term; 0 when none. */
  readonly gradedPerYear: number;
}

/** How often a course runs, from its recent terms. */
export type Offering =
  "every-term" | "fall" | "spring" | "summer" | "occasionally";

/** The words for each Offering, in the page's language. */
export interface OfferingLabels {
  readonly everyTerm: string;
  readonly fallOnly: string;
  readonly springOnly: string;
  readonly summerOnly: string;
  readonly occasionally: string;
}

/** How often a course runs, in words. */
export function offeringLabel(
  offering: Offering,
  labels: OfferingLabels,
): string {
  switch (offering) {
    case "every-term":
      return labels.everyTerm;
    case "fall":
      return labels.fallOnly;
    case "spring":
      return labels.springOnly;
    case "summer":
      return labels.summerOnly;
    case "occasionally":
      return labels.occasionally;
  }
}

/**
 * "Every term" when it ran in at least 2 of the 3 falls and 2 of the 3
 * springs; one season when only that season is regular with 0 in the other
 * main season; "occasionally" for mixed or sparse recent offerings; undefined
 * when it has not run in the recent 3-year window.
 */
export function offeringOf(recentTerms: readonly Term[]): Offering | undefined {
  if (recentTerms.length === 0) {
    return undefined;
  }
  const count = (season: Term["season"]) =>
    recentTerms.filter((term) => term.season === season).length;
  const falls = count("fall");
  const springs = count("spring");
  const summers = count("summer");
  if (falls >= 2 && springs >= 2) {
    return "every-term";
  }
  if (falls >= 2 && springs === 0) {
    return "fall";
  }
  if (springs >= 2 && falls === 0) {
    return "spring";
  }
  if (summers >= 2 && falls === 0 && springs === 0) {
    return "summer";
  }
  return "occasionally";
}

/** The hundreds a course number is in, such as 500 for COMP SCI 577. */
export function levelOf(code: string): number | undefined {
  const number = /(\d+)\s*$/.exec(code)?.[1];
  return number === undefined
    ? undefined
    : Math.floor(Number(number) / 100) * 100;
}

/** Rounds to 2 significant figures, as "~2,400 students a year" shows it. */
export function roughly(value: number): number {
  if (value <= 0) {
    return 0;
  }
  const scale = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1);
  return Math.round(value / scale) * scale;
}
