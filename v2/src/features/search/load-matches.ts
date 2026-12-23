import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Instructor, Subject } from "../../domain/course/course.ts";
import type { MajorMatches } from "../../domain/program/major.ts";
import type { SearchQuery } from "./search-query.ts";

/** Subjects, instructors and majors whose names match a search's words. */
export interface EntityMatches {
  readonly subjects: readonly Subject[];
  readonly instructors: readonly Instructor[];
  /** Majors, with the Labs `majors` flag on and some matching. */
  readonly majors?: MajorMatches | undefined;
}

/** How many of each the search page shows above its courses. */
export const matchCount = 3;

const none: EntityMatches = { subjects: [], instructors: [] };

/**
 * The subjects a search's words name, for links above the first page of
 * courses. The instructors come with the courses (ShowSearchPage's
 * matching instructors), so they cost no call of their own. They are
 * extras: if the API can't say, the page shows the courses without them.
 */
export async function loadMatches(
  api: Pick<VisitorApi, "searchSubjects">,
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
    const subjects = await api.searchSubjects(query.query, matchCount);
    return { subjects, instructors: [] };
  } catch {
    // Extras only; the courses still show.
    return none;
  }
}
