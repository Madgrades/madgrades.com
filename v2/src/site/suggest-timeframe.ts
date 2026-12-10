import type { VisitorApi } from "../api/server/madgrades-api.ts";
import type {
  CourseGrades,
  CourseSuggestion,
  SuggestResult,
} from "../domain/course/course.ts";
import { sumGrades } from "../domain/grades/grades.ts";
import {
  isTermInBounds,
  timeframeBounds,
  type TimeframePreset,
} from "../domain/terms/timeframe.ts";
import { newestGradedTermOf } from "./load-chrome.ts";

/**
 * Scopes one course suggestion's grades to `preset` using its per-term
 * offerings, falling back gracefully to all-time grades for retired courses.
 */
export function scopeCourseSuggestion(
  course: CourseSuggestion,
  courseGrades: CourseGrades | undefined,
  preset: TimeframePreset,
  anchorTermCode: number | undefined,
): CourseSuggestion {
  if (preset === "all" || course.grades?.kind !== "graded") {
    return { ...course, gradesTimeframe: "all" };
  }
  const bounds = timeframeBounds({ kind: "preset", preset }, anchorTermCode);
  if (bounds === undefined || courseGrades === undefined) {
    return { ...course, gradesTimeframe: "all" };
  }
  const scoped = sumGrades(
    courseGrades.offerings
      .filter((offering) => isTermInBounds(offering.termCode, bounds))
      .map((offering) => offering.grades),
  );
  if (scoped.kind !== "graded") {
    return { ...course, gradesTimeframe: "all" };
  }
  return {
    ...course,
    grades: scoped,
    gradesTimeframe: preset,
  };
}

/**
 * Scopes the top course suggestion's preview histogram to `preset`.
 * When `preset` is `"all"`, performs zero extra API calls.
 */
export async function scopeSuggestPreview(
  api: Pick<VisitorApi, "terms" | "listCourses" | "courseGrades">,
  result: SuggestResult,
  preset: TimeframePreset,
): Promise<SuggestResult> {
  const top = result.courses[0];
  if (preset === "all" || top === undefined || top.grades?.kind !== "graded") {
    return result;
  }
  const [anchorTerm, grades] = await Promise.all([
    newestGradedTermOf(api),
    api.courseGrades(top.id),
  ]);
  const scopedTop = scopeCourseSuggestion(
    top,
    grades,
    preset,
    anchorTerm?.code,
  );
  return {
    ...result,
    courses: [scopedTop, ...result.courses.slice(1)],
  };
}
