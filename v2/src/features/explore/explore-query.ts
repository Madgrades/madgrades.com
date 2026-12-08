import {
  choiceParam,
  instructorsParam,
  listParam,
  pageParam,
} from "../../domain/url/url-params.ts";
import type { Instructor } from "../../domain/course/course.ts";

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
  readonly instructors: readonly string[];
  /** Entries need at least this many A to F grades per report on average. */
  readonly minCountAvg: number;
  /** And at least this many in all. */
  readonly minGpaTotal: number;
}

export const rowsPerPage = 15;

/** v1's minimums, which hide small classes unless instructors are picked. */
const minimums: Readonly<
  Record<ExploreEntity, { countAvg: number; gpaTotal: number }>
> = {
  course: { countAvg: 25, gpaTotal: 1500 },
  instructor: { countAvg: 25, gpaTotal: 500 },
  subject: { countAvg: 1, gpaTotal: 500 },
};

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

/**
 * Parses an explore URL. Instructors the API doesn't know are left out, as
 * v1 ignored them; `known` is what the API returned for the URL's IDs.
 */
export function exploreQueryFromUrl(
  entity: ExploreEntity,
  params: URLSearchParams,
  known: ReadonlyMap<string, Instructor>,
): ExploreQuery {
  const instructors = instructorsParam(params, "instructors").filter((id) =>
    known.has(id),
  );
  const unfiltered = instructors.length === 0;
  const minimum = (name: string, fallback: number) => {
    const value = Number(params.get(name) ?? "");
    return Number.isInteger(value) && value >= 0 && params.has(name)
      ? value
      : fallback;
  };
  return {
    entity,
    ...sortFromUrl(params),
    subjects: entity === "subject" ? [] : listParam(params, "subjects"),
    instructors: entity === "subject" ? [] : instructors,
    minCountAvg: minimum(
      "min_count_avg",
      unfiltered ? minimums[entity].countAvg : 0,
    ),
    minGpaTotal: minimum(
      "min_gpa_total",
      unfiltered ? minimums[entity].gpaTotal : 0,
    ),
  };
}

/** A sorted table's page, sort and order from v1's parameters. */
export function sortFromUrl(params: URLSearchParams): {
  page: number;
  sort: ExploreSort;
  order: SortOrder;
} {
  return {
    page: pageParam(params),
    sort:
      choiceParam(params, "sort", ["gpa_total", "count_avg", "gpa"] as const) ??
      "gpa_total",
    order: choiceParam(params, "order", ["asc", "desc"] as const) ?? "desc",
  };
}

const orderBy: Readonly<Record<ExploreSort, string>> = {
  gpa_total: "graded",
  count_avg: "average_graded",
  gpa: "gpa",
};

/** The API's `order_by` for a sort and order. */
export function orderByOf(sort: ExploreSort, order: SortOrder): string {
  return `${orderBy[sort]}${order === "desc" ? " desc" : ""}`;
}

/** The API filter for the minimums, as AIP-160. */
export function minimumFilter(query: ExploreQuery): string {
  return [
    query.minGpaTotal > 0 ? `graded >= ${String(query.minGpaTotal)}` : "",
    query.minCountAvg > 0
      ? `average_graded >= ${String(query.minCountAvg)}`
      : "",
  ]
    .filter((part) => part !== "")
    .join(" AND ");
}

/** Clicking a column sorts by it ascending, and again flips the order, as v1. */
export function nextSort(
  query: Pick<ExploreQuery, "sort" | "order">,
  sort: ExploreSort,
): { sort: ExploreSort; order: SortOrder } {
  if (query.sort !== sort) {
    return { sort, order: "asc" };
  }
  return { sort, order: query.order === "asc" ? "desc" : "asc" };
}
