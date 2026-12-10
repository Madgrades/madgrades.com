import type { ShortlistCourse } from "../../domain/shortlist/shortlist.ts";

/** The route that returns comparison data for a list of course codes. */
export function shortlistCoursesPath(codes: readonly string[]): string {
  const params = new URLSearchParams({ codes: codes.join(",") });
  return `/shortlist/courses?${params.toString()}`;
}

/** Fetches comparison data for up to 20 saved course codes from this site. */
export async function fetchShortlistCourses(
  codes: readonly string[],
  signal: AbortSignal,
): Promise<readonly ShortlistCourse[]> {
  if (codes.length === 0) {
    return [];
  }
  const response = await fetch(shortlistCoursesPath(codes), { signal });
  if (!response.ok) {
    throw new Error(
      `Shortlist request failed with status ${String(response.status)}`,
    );
  }
  const data = (await response.json()) as { courses: readonly ShortlistCourse[] };
  return data.courses;
}
