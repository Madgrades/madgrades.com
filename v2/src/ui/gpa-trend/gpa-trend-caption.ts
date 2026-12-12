import {
  roundToTwentieth,
  type CourseTrend,
  type PeriodAverage,
} from "../../domain/course/gpa-trend.ts";
import { fewGradesBelow, gpaOf } from "../../domain/grades/grades.ts";
import { formatRoughGpa } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import { gpaTrendMessages as m } from "./gpa-trend.messages.ts";

/** A span of years as the caption says it: "1996 to 1998", or "2026". */
export function trendYears(span: {
  readonly firstYear: number;
  readonly lastYear: number;
}): string {
  return span.firstYear === span.lastYear
    ? String(span.firstYear)
    : t(m.years, {
        first: String(span.firstYear),
        last: String(span.lastYear),
      });
}

/**
 * One end's bracket: its years, and "only N grades" when the average rests
 * on fewer than `fewGradesBelow` A to F grades (DESIGN.md rule 4).
 */
function endYears(end: PeriodAverage): string {
  const years = trendYears(end);
  return end.grades < fewGradesBelow
    ? t(m.yearsFew, { years, count: end.grades })
    : years;
}

/** The change in every UW course's average over the caption's years. */
export function campusChange(trend: CourseTrend): number | undefined {
  return trend.campus === undefined
    ? undefined
    : gpaOf(trend.campus.late.counts) - gpaOf(trend.campus.early.counts);
}

/**
 * The sentences under a trend line: the course's average over its first and
 * last years, read from the data rather than the line's ends (#717), then
 * how every UW course's average moved over the same years. The second is
 * undefined when campus grades weren't available.
 */
export function gpaTrendCaption(trend: CourseTrend): {
  readonly course: string;
  readonly campus: string | undefined;
} {
  const { early, late } = trend;
  const course = t(m.course, {
    start: formatRoughGpa(roundToTwentieth(early.gpa)),
    startYears: endYears(early),
    end: formatRoughGpa(roundToTwentieth(late.gpa)),
    endYears: endYears(late),
  });
  const moved = campusChange(trend);
  if (moved === undefined) {
    return { course, campus: undefined };
  }
  const change = roundToTwentieth(Math.abs(moved));
  const campus = t(m.campus, {
    direction: change === 0 ? "same" : moved > 0 ? "rose" : "fell",
    change: formatRoughGpa(change),
  });
  return { course, campus };
}
