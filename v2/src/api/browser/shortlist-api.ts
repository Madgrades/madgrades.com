import type { ShortlistCourse } from "../../domain/shortlist/shortlist.ts";
import {
  applyTimeframeParams,
  type Timeframe,
} from "../../domain/terms/timeframe.ts";

/**
 * Raised when the answer's shape changes, so a browser never reads the copy
 * it kept of an older one.
 */
const answerVersion = "2";

/** The route that returns comparison data for a list of course codes. */
export function shortlistCoursesPath(
  codes: readonly string[],
  timeframe?: Timeframe,
): string {
  const params = new URLSearchParams({
    codes: codes.join(","),
    v: answerVersion,
  });
  if (timeframe !== undefined) {
    applyTimeframeParams(params, timeframe);
  }
  return `/shortlist/courses?${params.toString()}`;
}

/** Fetches comparison data for up to 20 saved course codes from this site. */
export async function fetchShortlistCourses(
  codes: readonly string[],
  signal: AbortSignal,
  timeframe?: Timeframe,
): Promise<readonly ShortlistCourse[]> {
  if (codes.length === 0) {
    return [];
  }
  const response = await fetch(shortlistCoursesPath(codes, timeframe), {
    signal,
  });
  if (!response.ok) {
    throw new Error(
      `Shortlist request failed with status ${String(response.status)}`,
    );
  }
  const data = (await response.json()) as {
    courses: readonly ShortlistCourse[];
  };
  return data.courses;
}
