import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Instructor, Subject } from "../../domain/course/course.ts";
import type { SearchQuery } from "./search-query.ts";

/** Subjects and instructors whose names match a search's words. */
export interface EntityMatches {
  readonly subjects: readonly Subject[];
  readonly instructors: readonly Instructor[];
}

/** How many of each the search page shows above its courses. */
export const matchCount = 3;

const none: EntityMatches = { subjects: [], instructors: [] };

/**
 * The subjects and instructors a search's words name, for links above the
 * first page of courses. They are extras: if the API can't say, the page
 * shows the courses without them.
 */
export async function loadMatches(
  api: Pick<VisitorApi, "searchSubjects" | "searchInstructors">,
  query: SearchQuery,
): Promise<EntityMatches> {
  if (
    query.query === "" ||
    query.page !== 1 ||
    query.compareWith !== undefined
  ) {
    return none;
  }
  try {
    const [subjects, instructors] = await Promise.all([
      api.searchSubjects(query.query, matchCount),
      api.searchInstructors(query.query, matchCount),
    ]);
    return { subjects, instructors };
  } catch {
    // Extras only; the courses still show.
    return none;
  }
}
