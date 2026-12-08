import type { ListQuery, VisitorApi } from "../../api/server/madgrades-api.ts";
import type {
  Course,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import type { SearchQuery, SearchSort } from "./search-query.ts";

/** v1's page of results. */
export const resultsPerPage = 25;

/** The API's limit on a filter's restrictions, counting each of a group's. */
const maxRestrictions = 10;

/** What the search page shows. */
export interface SearchResults {
  readonly courses: readonly Course[];
  /** How many courses match in all. */
  readonly total: number;
  readonly pages: number;
  readonly subjects: ReadonlyMap<string, Subject>;
  /** The filters' instructors, for their chips. */
  readonly instructors: ReadonlyMap<string, Instructor>;
  readonly compareCourse: Course | undefined;
}

/**
 * Finds a page of courses for a search: the API's search when there are
 * words, with the filters and sort in the same call, and its course list
 * otherwise. Either way it's one call for the page, with an exact count.
 */
export async function loadSearch(
  api: Pick<
    VisitorApi,
    "subjects" | "instructors" | "course" | "listCourses" | "searchCourses"
  >,
  query: SearchQuery,
): Promise<SearchResults> {
  const list: ListQuery = {
    filter: searchFilter(query),
    orderBy: orderBy(query.sort, query.query !== ""),
    offset: (query.page - 1) * resultsPerPage,
    pageSize: resultsPerPage,
  };
  const [subjects, instructors, compareCourse, found] = await Promise.all([
    api.subjects(),
    api.instructors(query.instructors),
    query.compareWith === undefined ? undefined : api.course(query.compareWith),
    query.query === ""
      ? api.listCourses(list)
      : api.searchCourses(query.query, list),
  ]);
  return {
    courses: found.items,
    total: found.total,
    pages: Math.max(1, Math.ceil(found.total / resultsPerPage)),
    subjects,
    instructors,
    compareCourse,
  };
}

/**
 * The API's `order_by` for a sort. Without words, "Best Match" is v1's
 * default, the most graded courses first.
 */
export function orderBy(sort: SearchSort, hasWords: boolean): string {
  switch (sort) {
    case "relevance":
      return hasWords ? "" : "graded desc";
    case "number":
      return "number";
    case "number_desc":
      return "number desc";
  }
}

/**
 * The AIP-160 filter for the picked subjects and instructors: courses in
 * any of the subjects and taught by any of the instructors, as v1 matched
 * them. The API takes at most 10 restrictions, so later picks past that
 * are left out.
 */
export function searchFilter(query: SearchQuery): string {
  const subjects = query.subjects.filter(isPlainId).slice(0, maxRestrictions);
  const instructors = query.instructors
    .filter(isPlainId)
    .slice(0, maxRestrictions - subjects.length);
  return [anyOf("subjects", subjects), anyOf("instructors", instructors)]
    .filter((group) => group !== "")
    .join(" AND ");
}

/** `field` has any of `ids`, as one restriction or a parenthesized group. */
function anyOf(field: string, ids: readonly string[]): string {
  const restrictions = ids.map((id) => `${field}:"${field}/${id}"`);
  return restrictions.length > 1
    ? `(${restrictions.join(" OR ")})`
    : (restrictions[0] ?? "");
}

/** An ID that can go in a filter's quoted resource name as is. */
function isPlainId(id: string): boolean {
  return /^[\w-]+$/.test(id);
}
