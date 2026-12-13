import {
  fewGradesBelow,
  gpaOf,
  gradedTotal,
  type GradeCounts,
} from "../grades/grades.ts";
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
 *   describe (63 courses at 0.65);
 * - a single step doesn't fit clearly better (#717): BIC(line) minus
 *   BIC(step) is at most `maxStepEvidence`, 6 being "strong" evidence on
 *   Kass and Raftery's scale (JASA 1995). A step makes a high R² too, so
 *   without this PSYCH 202 got one line through two flat eras. 208 courses
 *   become 186;
 * - both of the caption's ends (`trendEnds`) hold at least `fewGradesBelow`
 *   A to F grades, even widened: a line through terms that each graded a
 *   handful overstates what is known (#717 review). 186 become 176.
 * - the course holds at least `minGrades` A to F grades in all, so a small
 *   course shows its dots alone (statistics review, 2026-12-13): grade
 *   points spread about 0.9 within a course, so under 100 grades its GPA
 *   is uncertain by about 0.1 or more, most of the `minChange` a line
 *   needs. With both ends at 30 or more, only courses of 60 to 99 grades
 *   could reach it; on course-db in December 2026 none of the 176 lines
 *   does, so it guards new data. (A course with fewer than 3 terms never qualifies anyway:
 *   `minTerms` is 8.)
 * The caption hedges when an end holds under `hedgeEndGradesBelow` grades:
 *   two ends of 100 grades each differ by chance by about 0.13 (one
 *   standard error), close to `minChange`. That assumes independent
 *   grades; terms vary more than that (#683), so it is a lower bound.
 */
export const gpaTrendRule = {
  minTerms: 8,
  minYears: 6,
  minFit: 0.65,
  minChange: 0.15,
  /** Terms each side of a step's break. */
  minStepSide: 2,
  maxStepEvidence: 6,
  minGrades: 100,
  hedgeEndGradesBelow: 100,
} as const;

/** How many years at each end the caption averages, at least. */
export const captionYears = 3;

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

/** The students-weighted sum of squares around the weighted mean. */
function weightedSpread(points: readonly TrendPoint[]): number {
  let weight = 0;
  let sum = 0;
  for (const point of points) {
    weight += point.students;
    sum += point.students * point.gpa;
  }
  if (weight <= 0) {
    return 0;
  }
  const mean = sum / weight;
  return points.reduce(
    (spread, point) => spread + point.students * (point.gpa - mean) ** 2,
    0,
  );
}

/**
 * How much better one step (two flat eras, the break anywhere with at least
 * `minStepSide` terms each side) fits than a straight line: BIC(line) minus
 * BIC(step), where each BIC is n ln(RSS / W) + k ln n on the n graded terms,
 * RSS weighted by students and W the total weight, so each term counts as
 * one observation. The line has 2 parameters and the step 3 (two means and
 * where it breaks), but the step is charged 2 ln n more, not ln n: a break's
 * location is not a regular parameter, and searching over it overfits more
 * than one ordinary parameter does, so change-point BICs charge it extra
 * (Zhang and Siegmund's modified BIC, Biometrics 2007). Positive favours
 * the step. A screening rule, not a test (#683). Undefined when there are
 * too few terms for a step.
 */
export function stepEvidence(
  points: readonly TrendPoint[],
): number | undefined {
  const side = gpaTrendRule.minStepSide;
  const n = points.length;
  if (n < side * 2) {
    return undefined;
  }
  const spread = weightedSpread(points);
  const lineResidual = spread * (1 - (fitGpaLine(points)?.fit ?? 0));
  let stepResidual = Number.POSITIVE_INFINITY;
  for (let split = side; split <= n - side; split += 1) {
    stepResidual = Math.min(
      stepResidual,
      weightedSpread(points.slice(0, split)) +
        weightedSpread(points.slice(split)),
    );
  }
  if (lineResidual <= 0) {
    return Number.NEGATIVE_INFINITY;
  }
  if (stepResidual <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  return n * Math.log(lineResidual / stepResidual) - 2 * Math.log(n);
}

/** The course's trend line when it qualifies under `gpaTrendRule`. */
export function courseTrendLine(
  points: readonly TrendPoint[],
): GpaLine | undefined {
  if (
    points.length < gpaTrendRule.minTerms ||
    points.reduce((sum, point) => sum + point.students, 0) <
      gpaTrendRule.minGrades
  ) {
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
    onScale(line.end) &&
    (stepEvidence(points) ?? 0) <= gpaTrendRule.maxStepEvidence &&
    endsHoldEnoughGrades(points)
    ? line
    : undefined;
}

/** Whether both caption ends rest on at least `fewGradesBelow` grades. */
function endsHoldEnoughGrades(points: readonly TrendPoint[]): boolean {
  const ends = trendEnds(points);
  return (
    ends !== undefined &&
    ends.early.grades >= fewGradesBelow &&
    ends.late.grades >= fewGradesBelow
  );
}

/** The weighted average GPA of some graded terms, as the caption reads it. */
export interface PeriodAverage {
  /** The first and last years that have graded terms. */
  readonly firstYear: number;
  readonly lastYear: number;
  readonly gpa: number;
  /** A to F grades the average rests on. */
  readonly grades: number;
}

/**
 * The students-weighted GPA of some terms, with the years they fall in.
 * Undefined when there are none or they graded no one.
 */
export function periodAverage(
  points: readonly TrendPoint[],
): PeriodAverage | undefined {
  const grades = points.reduce((sum, point) => sum + point.students, 0);
  const years = points.map((point) => point.term.year);
  if (years.length === 0 || grades <= 0) {
    return undefined;
  }
  return {
    firstYear: Math.min(...years),
    lastYear: Math.max(...years),
    gpa:
      points.reduce((sum, point) => sum + point.students * point.gpa, 0) /
      grades,
    grades,
  };
}

/**
 * One end's terms: those within `captionYears` calendar years of the end,
 * widened a year at a time until they hold `fewGradesBelow` grades, but
 * never past a third of the course's terms, so a thin end reads more of
 * the data without turning into the course's middle (#717 review); one
 * still short means no line (`courseTrendLine`).
 * `ordered` starts at the end being read.
 */
function endTerms(ordered: readonly TrendPoint[]): readonly TrendPoint[] {
  const edge = ordered[0];
  if (edge === undefined) {
    return [];
  }
  const maxTerms = Math.floor(ordered.length / 3);
  const within = (years: number) =>
    ordered.filter(
      (point) => Math.abs(point.term.year - edge.term.year) < years,
    );
  const grades = (terms: readonly TrendPoint[]) =>
    terms.reduce((sum, point) => sum + point.students, 0);
  let terms = within(captionYears);
  for (
    let years = captionYears + 1;
    grades(terms) < fewGradesBelow;
    years += 1
  ) {
    const wider = within(years);
    if (wider.length > maxTerms) {
      break;
    }
    terms = wider;
  }
  return terms;
}

/**
 * What the caption reads: the average of the course's first and last
 * `captionYears` calendar years, widened at a thin end (`endTerms`), so it
 * says what the data did rather than where the line's ends fall (#717). A
 * course whose end is still under `fewGradesBelow` grades gets no line. A
 * qualifying course spans at least `minYears` and each end holds at most a
 * third of its terms, so the two never overlap.
 */
export function trendEnds(
  points: readonly TrendPoint[],
): { readonly early: PeriodAverage; readonly late: PeriodAverage } | undefined {
  const early = periodAverage(endTerms(points));
  const late = periodAverage([...endTerms(points.toReversed())].reverse());
  return early === undefined || late === undefined
    ? undefined
    : { early, late };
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

/** A GPA or a change rounded to the nearest 0.05, as captions say it. */
export function roundToTwentieth(value: number): number {
  return Math.round(value * 20) / 20;
}

/** Every UW course's grades over one end of the caption, summed. */
export interface CampusPeriod {
  readonly firstYear: number;
  readonly lastYear: number;
  /** The fall and spring terms summed, oldest first. */
  readonly terms: readonly Term[];
  readonly counts: GradeCounts;
}

/** What the course page draws and says about a qualifying course's trend. */
export interface CourseTrend {
  readonly line: GpaLine;
  /** The course's average over its first and last years. */
  readonly early: PeriodAverage;
  readonly late: PeriodAverage;
  /**
   * Every UW course's grades over the same years, or undefined when campus
   * grades for them couldn't be loaded.
   */
  readonly campus:
    { readonly early: CampusPeriod; readonly late: CampusPeriod } | undefined;
}
