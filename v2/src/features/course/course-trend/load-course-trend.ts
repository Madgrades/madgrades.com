import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import type { GpaPoint } from "../../../domain/course/course-view.ts";
import {
  courseTrendLine,
  fitGpaLine,
  gradedTermCodesBetween,
  trendPoints,
  type CourseTrend,
  type TrendPoint,
} from "../../../domain/course/gpa-trend.ts";
import { gpaOf, gradedTotal } from "../../../domain/grades/grades.ts";
import { termFromCode } from "../../../domain/terms/term.ts";

/**
 * The course's trend line and the campus-wide change over the same terms,
 * or undefined when the course doesn't qualify (`gpaTrendRule`). Campus
 * grades are only asked for once a course qualifies; each term's is cached
 * by the API client, so they're loaded once per term, not per course.
 */
export async function loadCourseTrend(
  api: Pick<VisitorApi, "termGrades">,
  series: readonly GpaPoint[],
): Promise<CourseTrend | undefined> {
  const line = courseTrendLine(trendPoints(series));
  if (line === undefined) {
    return undefined;
  }
  const codes = gradedTermCodesBetween(line.first, line.last);
  const campus = await Promise.all(
    codes.map(async (code): Promise<TrendPoint[]> => {
      const term = termFromCode(code);
      const grades = await api.termGrades(code);
      return term === undefined || grades.kind !== "graded"
        ? []
        : [
            {
              term,
              gpa: gpaOf(grades.counts),
              students: gradedTotal(grades.counts),
            },
          ];
    }),
  );
  const campusLine = fitGpaLine(campus.flat());
  return {
    line,
    campusChange:
      campusLine === undefined ? undefined : campusLine.end - campusLine.start,
  };
}
