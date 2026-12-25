import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Instructor, Subject } from "../../domain/course/course.ts";
import type { MajorMatches } from "../../domain/program/major.ts";
import type { SearchQuery } from "./search-query.ts";

/** A course catalog tag a search's words name, as a link to its courses. */
export interface TagMatch {
  readonly name: string;
  readonly href: string;
  /** How many courses have it, such as "104 courses"; none beside filters. */
  readonly count: string | undefined;
}

/** Subjects, instructors and majors whose names match a search's words. */
export interface EntityMatches {
  readonly subjects: readonly Subject[];
  readonly instructors: readonly Instructor[];
  /** Course catalog tags, with the Labs `catalog-tags` flag on. */
  readonly tags?: readonly TagMatch[] | undefined;
  /** Whether the words name a tag outright, so they come first. */
  readonly tagsLead?: boolean | undefined;
  /** Majors, with the Labs `majors` flag on and some matching. */
  readonly majors?: MajorMatches | undefined;
}

/** How many of each the search page shows above its courses. */
export const matchCount = 3;

/** How many majors ShowSearchPage gives at most. */
export const majorMatchCount = 5;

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
