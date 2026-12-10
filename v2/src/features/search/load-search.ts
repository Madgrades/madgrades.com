import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type {
  CourseCardView,
  SearchView,
} from "../../domain/listing/list-views.ts";
import { courseMatchesLevel } from "./catalog-groups.ts";
import type { SearchQuery } from "./search-query.ts";

/** What the search page shows. */
export type SearchResults = SearchView;

const coursesPerPage = 25;
/** Upper bound on pages scanned when filtering client-side by course level. */
const maxLevelScanPages = 8;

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
 * When a level facet is active, scans up to 8 pages in parallel and filters
 * by the course number's hundreds digit.
 */
export async function loadSearch(
  api: Pick<VisitorApi, "searchPage">,
  query: SearchQuery,
): Promise<SearchResults> {
  const defaultBrowse = query.query === "" && query.sort === "relevance";
  const baseRequest = {
    query: query.query,
    subjects: query.subjects,
    instructors: query.instructors,
    sort: query.sort,
    compareWith: query.compareWith,
    termCode: query.termCode,
    offeringPattern: query.offering,
  };

  if (query.levels.length === 0) {
    const result = await api.searchPage({
      ...baseRequest,
      page: query.page,
    });
    return defaultBrowse
      ? { ...result, courses: prioritizeActiveGraded(result.courses) }
      : result;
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
  const filtered = [first, ...rest]
    .flatMap((page) => page.courses)
    .filter((course) =>
      levels.some((level) => courseMatchesLevel(course, level)),
    );
  const matched = defaultBrowse ? prioritizeActiveGraded(filtered) : filtered;
  const pages = Math.max(1, Math.ceil(matched.length / coursesPerPage));
  const start = (query.page - 1) * coursesPerPage;
  return {
    ...first,
    courses: matched.slice(start, start + coursesPerPage),
    total: matched.length,
    pages,
  };
}
