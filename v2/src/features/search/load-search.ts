import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type {
  CourseCardView,
  SearchView,
} from "../../domain/listing/list-views.ts";
import { suggestTags } from "./named-tags/suggest-tags.ts";
import type { SearchQuery } from "./search-query.ts";

/** What the search page shows. */
export type SearchResults = SearchView;

function browseTier(course: CourseCardView): number {
  const { grades, recentTerms } = course.cues;
  if (grades.kind === "graded" && recentTerms.length > 0) {
    return 0;
  }
  if (grades.kind === "graded") {
    return 1;
  }
  return 2;
}

/**
 * Keeps active, graded courses ahead of historical-only and ungraded rows
 * during queryless browsing while preserving the API's graded-volume order
 * within each tier.
 */
function prioritizeActiveGraded(
  courses: readonly CourseCardView[],
): readonly CourseCardView[] {
  return [...courses].sort((a, b) => browseTier(a) - browseTier(b));
}

/**
 * Finds a page of courses for a search: relevance-ranked when there are words,
 * or ordered by graded volume (active graded courses first) when browsing
 * without a query. Explicit sort parameters always pass through unchanged.
 * Undefined when a catalog designation the search names doesn't exist.
 */
export async function loadSearch(
  api: Pick<VisitorApi, "searchPage">,
  query: SearchQuery,
  options: {
    /** Also read every designation, for the filter's choices and
     * {@link withNamedTags}. */
    readonly listDesignations: boolean;
  } = { listDesignations: false },
): Promise<SearchResults | undefined> {
  const defaultBrowse = query.query === "" && query.sort === "relevance";
  const result = await api.searchPage({
    query: query.query,
    subjects: query.subjects,
    instructors: query.instructors,
    sort: query.sort,
    page: query.page,
    compareWith: query.compareWith,
    termCode: query.termCode,
    offeringPattern: query.offering,
    levels: query.levels,
    designations: query.designations,
    listDesignations: options.listDesignations,
  });
  if (result === undefined) {
    return undefined;
  }
  return defaultBrowse
    ? { ...result, courses: prioritizeActiveGraded(result.courses) }
    : result;
}

/**
 * A page of search results, read with every designation, with the tags its
 * words name.
 */
export async function withNamedTags(
  api: Pick<VisitorApi, "searchPage">,
  result: SearchView | undefined,
  query: Pick<SearchQuery, "query" | "page" | "compareWith">,
): Promise<SearchView | undefined> {
  if (
    result === undefined ||
    query.query === "" ||
    query.page !== 1 ||
    query.compareWith !== undefined
  ) {
    return result;
  }
  const offered = await suggestTags(
    api,
    query.query,
    {
      tags: result.matchingDesignations ?? [],
      lead: result.matchingDesignationsLead === true,
    },
    () => Promise.resolve(result.allDesignations ?? []),
  );
  return {
    ...result,
    matchingDesignations: offered.tags,
    matchingDesignationsLead: offered.lead,
  };
}
