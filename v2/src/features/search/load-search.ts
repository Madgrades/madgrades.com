import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { SearchView } from "../../domain/listing/list-views.ts";
import type { SearchQuery } from "./search-query.ts";

/** What the search page shows. */
export type SearchResults = SearchView;

/**
 * Finds a page of courses for a search in one call: the API's search when
 * there are words, its course list otherwise, with the filters' chips, the
 * course being compared and the query search corrected a typo to.
 */
export function loadSearch(
  api: Pick<VisitorApi, "searchPage">,
  query: SearchQuery,
): Promise<SearchResults> {
  return api.searchPage({
    query: query.query,
    subjects: query.subjects,
    instructors: query.instructors,
    sort: query.sort,
    page: query.page,
    compareWith: query.compareWith,
  });
}
