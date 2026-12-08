import {
  choiceParam,
  instructorsParam,
  listParam,
  pageParam,
} from "../../domain/url/url-params.ts";
import type { Instructor } from "../../domain/course/course.ts";

/** How results are sorted, as v1's "Sort by" offered. */
export type SearchSort = "relevance" | "number" | "number_desc";

/** A search page's request, parsed from v1's URL parameters. */
export interface SearchQuery {
  readonly query: string;
  readonly page: number;
  readonly subjects: readonly string[];
  readonly instructors: readonly string[];
  readonly sort: SearchSort;
  readonly compareWith: string | undefined;
}

/**
 * Parses a search URL. Instructors the API doesn't know are left out, as
 * v1 ignored them; `known` is what the API returned for the URL's IDs.
 */
export function searchQueryFromUrl(
  params: URLSearchParams,
  known: ReadonlyMap<string, Instructor>,
): SearchQuery {
  const sort = choiceParam(params, "sort", ["relevance", "number"] as const);
  const order = choiceParam(params, "order", ["asc", "desc"] as const);
  return {
    query: (params.get("query") ?? "").trim().slice(0, 200),
    page: pageParam(params),
    subjects: listParam(params, "subjects"),
    instructors: instructorsParam(params, "instructors").filter((id) =>
      known.has(id),
    ),
    sort:
      sort === "number"
        ? order === "desc"
          ? "number_desc"
          : "number"
        : "relevance",
    compareWith: params.get("compareWith") ?? undefined,
  };
}

/** v1's `sort` and `order` for a sort choice. */
export function sortParams(sort: SearchSort): {
  sort?: string;
  order?: string;
} {
  switch (sort) {
    case "relevance":
      return {};
    case "number":
      return { sort: "number" };
    case "number_desc":
      return { sort: "number", order: "desc" };
  }
}

/** Compares course numbers as numbers first ("98" before "577"). */
export function compareNumbers(a: string, b: string): number {
  const difference = Number.parseInt(a, 10) - Number.parseInt(b, 10);
  return Number.isNaN(difference) || difference === 0
    ? a.localeCompare(b)
    : difference;
}
