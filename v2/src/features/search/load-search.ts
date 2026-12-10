import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { SearchView } from "../../domain/listing/list-views.ts";
import { courseMatchesLevel } from "./catalog-groups.ts";
import type { SearchQuery } from "./search-query.ts";

/** What the search page shows. */
export type SearchResults = SearchView;

const coursesPerPage = 25;
/** Upper bound on pages scanned when filtering client-side by course level. */
const maxLevelScanPages = 8;

/**
 * Finds a page of courses for a search: the API's search when there are words,
 * or a catalog ordered by course number when there are none. When a level
 * facet is active, scans up to 8 pages in parallel and filters by the course
 * number's hundreds digit.
 */
export async function loadSearch(
  api: Pick<VisitorApi, "searchPage">,
  query: SearchQuery,
): Promise<SearchResults> {
  const effectiveSort =
    query.query === "" && query.sort === "relevance" ? "number" : query.sort;
  const baseRequest = {
    query: query.query,
    subjects: query.subjects,
    instructors: query.instructors,
    sort: effectiveSort,
    compareWith: query.compareWith,
    termCode: query.termCode,
    offeringPattern: query.offering,
  };

  if (query.levels.length === 0) {
    return api.searchPage({
      ...baseRequest,
      page: query.page,
    });
  }

  const levels = query.levels;
  const first = await api.searchPage({
    ...baseRequest,
    page: 1,
  });
  const scanPages = Math.min(first.pages, maxLevelScanPages);
  const rest =
    scanPages > 1
      ? await Promise.all(
          Array.from({ length: scanPages - 1 }, (_, index) =>
            api.searchPage({
              ...baseRequest,
              page: index + 2,
            }),
          ),
        )
      : [];
  const matched = [first, ...rest]
    .flatMap((page) => page.courses)
    .filter((course) =>
      levels.some((level) => courseMatchesLevel(course, level)),
    );
  const pages = Math.max(1, Math.ceil(matched.length / coursesPerPage));
  const start = (query.page - 1) * coursesPerPage;
  return {
    ...first,
    courses: matched.slice(start, start + coursesPerPage),
    total: matched.length,
    pages,
  };
}
