import {
  choiceParam,
  instructorsParam,
  listParam,
  pageParam,
} from "../../domain/url/url-params.ts";

export type ExploreEntity = "course" | "instructor" | "subject";
export type ExploreSort = "gpa_total" | "count_avg" | "gpa";
export type SortOrder = "asc" | "desc";

/** An explore page's request, from v1's path and parameters. */
export interface ExploreQuery {
  readonly entity: ExploreEntity;
  readonly page: number;
  readonly sort: ExploreSort;
  readonly order: SortOrder;
  readonly subjects: readonly string[];
  /**
   * The URL's instructors; once the API answers, those that exist, since
   * v1 ignored the others.
   */
  readonly instructors: readonly string[];
  /**
   * Entries need at least this many A to F grades per report on average;
   * unset for v1's default, which the API applies.
   */
  readonly minCountAvg: number | undefined;
  /** And at least this many in all; unset for v1's default. */
  readonly minGpaTotal: number | undefined;
}

/** The entity in `/explore/{entity}`; v1 used the singular, plurals work too. */
export function entityFromPath(
  segment: string | undefined,
): ExploreEntity | undefined {
  switch ((segment ?? "").toLowerCase().replace(/\/$/, "")) {
    case "":
    case "course":
    case "courses":
      return "course";
    case "instructor":
    case "instructors":
      return "instructor";
    case "subject":
    case "subjects":
      return "subject";
    default:
      return undefined;
  }
}

/** Parses an explore URL. */
export function exploreQueryFromUrl(
  entity: ExploreEntity,
  params: URLSearchParams,
): ExploreQuery {
  const minimum = (name: string) => {
    const value = Number(params.get(name) ?? "");
    return Number.isInteger(value) && value >= 0 && params.has(name)
      ? value
      : undefined;
  };
  return {
    entity,
    page: pageParam(params),
    sort:
      choiceParam(params, "sort", ["gpa_total", "count_avg", "gpa"] as const) ??
      "gpa_total",
    order: choiceParam(params, "order", ["asc", "desc"] as const) ?? "desc",
    subjects: entity === "subject" ? [] : listParam(params, "subjects"),
    instructors:
      entity === "subject" ? [] : instructorsParam(params, "instructors"),
    minCountAvg: minimum("min_count_avg"),
    minGpaTotal: minimum("min_gpa_total"),
  };
}

/** Clicking a column sorts by it ascending, and again flips the order, as v1. */
export function nextSort(
  query: ExploreQuery,
  sort: ExploreSort,
): { sort: ExploreSort; order: SortOrder } {
  if (query.sort !== sort) {
    return { sort, order: "asc" };
  }
  return { sort, order: query.order === "asc" ? "desc" : "asc" };
}
