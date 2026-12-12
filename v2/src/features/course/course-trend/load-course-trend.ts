import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import type { GpaPoint } from "../../../domain/course/course-view.ts";
import {
  courseTrendLine,
  gradedTermCodesBetween,
  trendEnds,
  trendPoints,
  type CampusPeriod,
  type CourseTrend,
  type PeriodAverage,
} from "../../../domain/course/gpa-trend.ts";
import { sumGrades } from "../../../domain/grades/grades.ts";
import { termFromCode } from "../../../domain/terms/term.ts";

/**
 * The course's trend line, its first and last years' averages, and every
 * UW course's grades over those same years, or undefined when the course
 * doesn't qualify (`gpaTrendRule`). Campus grades are only asked for once a
 * course qualifies, and only for the years the caption reads; each term's
 * is cached by the API client, so they're loaded once per term, not per
 * course.
 */
export async function loadCourseTrend(
  api: Pick<VisitorApi, "termGrades">,
  series: readonly GpaPoint[],
): Promise<CourseTrend | undefined> {
  const points = trendPoints(series);
  const line = courseTrendLine(points);
  const ends = line === undefined ? undefined : trendEnds(points, line);
  if (line === undefined || ends === undefined) {
    return undefined;
  }
  const between = gradedTermCodesBetween(line.first, line.last).flatMap(
    (code) => termFromCode(code) ?? [],
  );
  const campusPeriod = async (
    period: PeriodAverage,
  ): Promise<CampusPeriod | undefined> => {
    const terms = between.filter(
      (term) => term.year >= period.firstYear && term.year <= period.lastYear,
    );
    const grades = await Promise.all(
      terms.map((term) => api.termGrades(term.code)),
    );
    // Every term or none: a sum missing a term isn't those years' average.
    if (grades.some((g) => g.kind !== "graded")) {
      return undefined;
    }
    const summed = sumGrades(grades);
    return summed.kind === "graded"
      ? {
          firstYear: period.firstYear,
          lastYear: period.lastYear,
          terms,
          counts: summed.counts,
        }
      : undefined;
  };
  const [early, late] = await Promise.all([
    campusPeriod(ends.early),
    campusPeriod(ends.late),
  ]);
  return {
    line,
    ...ends,
    campus:
      early === undefined || late === undefined ? undefined : { early, late },
  };
}
