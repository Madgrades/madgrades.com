import { gpaOf, gradedTotal } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import type { GpaPoint } from "./course-view.ts";

/**
 * When a course's GPA by term gets a trend line (#704, background in #683).
 * A course qualifies only when a straight line is a fair summary of it:
 * - `minTerms` graded terms over at least `minYears` calendar years, so a
 *   few terms with one instructor can't make a "trend";
 * - weighted R² of at least `minFit`. 0.5 drew a line on 721 courses
 *   (course-db 2026-12-11), many of them noisy; 0.65 keeps 208;
 * - the line moves at least `minChange` GPA between the first and last
 *   term, so a flat course gets no line;
 * - the line stays on the 0 to 4 scale at both ends. A line that runs past
 *   4.0 is fitting grades piled up at A, which a straight line can't
 *   describe (63 courses at 0.65).
 */
export const gpaTrendRule = {
  minTerms: 8,
  minYears: 6,
  minFit: 0.65,
  minChange: 0.15,
} as const;

/** One term's GPA and how many students it averages. */
export interface TrendPoint {
  readonly term: Term;
  readonly gpa: number;
  readonly students: number;
}

/** A fitted straight line, read off at the first and last terms. */
export interface GpaLine {
  readonly first: Term;
  readonly last: Term;
  /** The line's GPA at the first term. */
  readonly start: number;
  /** The line's GPA at the last term. */
  readonly end: number;
  /** Weighted R²: the share of term-to-term variation the line explains. */
  readonly fit: number;
}

/**
 * A term's place in time, in years: spring early in its year, summer mid
 * year, fall late. Codes alone aren't evenly spaced (Fall 2024 is 1252,
 * Spring 2025 is 1254).
 */
export function termTime(term: Term): number {
  const offset =
    term.season === "spring" ? 0.25 : term.season === "summer" ? 0.5 : 0.75;
  return term.year + offset;
}

/** The graded terms of a GPA series, oldest first. */
export function trendPoints(series: readonly GpaPoint[]): TrendPoint[] {
  return series
    .flatMap((point) =>
      point.kind === "graded"
        ? [
            {
              term: point.term,
              gpa: gpaOf(point.counts),
              students: gradedTotal(point.counts),
            },
          ]
        : [],
    )
    .sort((a, b) => a.term.code - b.term.code);
}

/**
 * Least squares on term GPA against time, each term weighted by the
 * students it graded, so a 20-student summer-sized term doesn't pull the
 * line as hard as a 600-student one. Undefined when there is no line to
 * fit: fewer than two terms, all in one term's time, or every GPA equal.
 */
export function fitGpaLine(points: readonly TrendPoint[]): GpaLine | undefined {
  const first = points[0];
  const last = points.at(-1);
  if (first === undefined || last === undefined) {
    return undefined;
  }
  let weight = 0;
  let sumX = 0;
  let sumY = 0;
  for (const point of points) {
    weight += point.students;
    sumX += point.students * termTime(point.term);
    sumY += point.students * point.gpa;
  }
  if (weight <= 0) {
    return undefined;
  }
  const meanX = sumX / weight;
  const meanY = sumY / weight;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const point of points) {
    const dx = termTime(point.term) - meanX;
    const dy = point.gpa - meanY;
    sxx += point.students * dx * dx;
    sxy += point.students * dx * dy;
    syy += point.students * dy * dy;
  }
  if (sxx === 0 || syy === 0) {
    return undefined;
  }
  const slope = sxy / sxx;
  const at = (term: Term) => meanY + slope * (termTime(term) - meanX);
  return {
    first: first.term,
    last: last.term,
    start: at(first.term),
    end: at(last.term),
    fit: (sxy * sxy) / (sxx * syy),
  };
}

/** The course's trend line when it qualifies under `gpaTrendRule`. */
export function courseTrendLine(
  points: readonly TrendPoint[],
): GpaLine | undefined {
  if (points.length < gpaTrendRule.minTerms) {
    return undefined;
  }
  const line = fitGpaLine(points);
  if (line === undefined) {
    return undefined;
  }
  const years = line.last.year - line.first.year;
  const onScale = (gpa: number) => gpa >= 0 && gpa <= 4;
  return years >= gpaTrendRule.minYears &&
    line.fit >= gpaTrendRule.minFit &&
    Math.abs(line.end - line.start) >= gpaTrendRule.minChange &&
    onScale(line.start) &&
    onScale(line.end)
    ? line
    : undefined;
}

/**
 * The fall and spring term codes from one term to another, inclusive: the
 * terms whose campus-wide GPA the course is compared against. UW codes end
 * in 2 (fall), 4 (spring) or 6 (summer, never graded).
 */
export function gradedTermCodesBetween(first: Term, last: Term): number[] {
  const codes: number[] = [];
  for (let code = first.code; code <= last.code; code += 1) {
    if (code % 10 === 2 || code % 10 === 4) {
      codes.push(code);
    }
  }
  return codes;
}

/**
 * Spring 2020 to Spring 2021, when UW-Madison let students take courses
 * pass/fail and grades were given differently; the chart shades them.
 */
export function isPandemicTerm(code: number): boolean {
  return code >= 1204 && code <= 1214;
}

/** A GPA or a change rounded to the nearest 0.05, as captions say it. */
export function roundToTwentieth(value: number): number {
  return Math.round(value * 20) / 20;
}

/** What the course page draws and says about a qualifying course's trend. */
export interface CourseTrend {
  readonly line: GpaLine;
  /**
   * How much the campus-wide line moved over the same terms, or undefined
   * when campus grades for them couldn't be loaded.
   */
  readonly campusChange: number | undefined;
}
