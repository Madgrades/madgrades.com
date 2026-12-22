import { courseQueryHref } from "../course-page/course-citations.ts";
import type { InstructorSummary } from "./instructor-summaries.ts";
import type { TileLinks } from "./instructor-tiles.ts";

/** Instructor tiles rendered inline before the "Show all" toggle loads the rest. */
export const initialVisibleInstructors = 6;

/** Filter and profile link builders for a course page's instructor tiles. */
export function instructorTileLinks(options: {
  readonly courseUrl: string;
  readonly selectedId: string | undefined;
  readonly termCode?: number | undefined;
  readonly extraParams?: Readonly<Record<string, string>> | undefined;
}): TileLinks {
  const { courseUrl, selectedId, termCode, extraParams } = options;
  return {
    filterHref: (instructor: InstructorSummary) =>
      courseQueryHref(courseUrl, {
        instructorId: selectedId === instructor.id ? undefined : instructor.id,
        termCode,
        extraParams,
      }),
    profileHref: (instructor: InstructorSummary) =>
      `/instructors/${encodeURIComponent(instructor.id)}`,
  };
}
