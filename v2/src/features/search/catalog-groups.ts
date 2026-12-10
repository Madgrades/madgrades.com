import { levelOf } from "../../domain/course/course-cues.ts";
import type { CourseCardView } from "../../domain/listing/list-views.ts";
import type { CourseLevel } from "./search-query.ts";

/**
 * Whether any of a course's listings sits in the requested level band.
 * 700 covers 700-level and above (graduate courses).
 */
export function courseMatchesLevel(
  course: Pick<CourseCardView, "codes">,
  level: CourseLevel,
): boolean {
  return course.codes.some((code) => {
    const band = levelOf(code);
    if (band === undefined) {
      return false;
    }
    return level === 700 ? band >= 700 : band === level;
  });
}
