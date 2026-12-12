import {
  roundToTwentieth,
  type CourseTrend,
} from "../../domain/course/gpa-trend.ts";
import { formatRoughGpa } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import { gpaTrendMessages as m } from "./gpa-trend.messages.ts";

/**
 * The two sentences under a trend line: the course's change read off the
 * line's ends, then the campus-wide change over the same years. The second
 * is left out when campus grades weren't available.
 */
export function gpaTrendCaption(trend: CourseTrend): readonly string[] {
  const { line, campusChange } = trend;
  const course = t(m.course, {
    direction: line.end > line.start ? "rose" : "fell",
    start: formatRoughGpa(roundToTwentieth(line.start)),
    end: formatRoughGpa(roundToTwentieth(line.end)),
    firstYear: String(line.first.year),
    lastYear: String(line.last.year),
  });
  if (campusChange === undefined) {
    return [course];
  }
  const change = roundToTwentieth(Math.abs(campusChange));
  const campus = t(m.campus, {
    direction: change === 0 ? "same" : campusChange > 0 ? "rose" : "fell",
    change: formatRoughGpa(change),
  });
  return [course, campus];
}
