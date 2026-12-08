import {
  choiceParam,
  instructorsParam,
  listParam,
  pageParam,
} from "../../domain/url/url-params.ts";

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
 * Parses a search URL. Instructors the API doesn't know are ignored, as v1
 * ignored them; the API leaves them out of its chips.
 */
export function searchQueryFromUrl(params: URLSearchParams): SearchQuery {
  const sort = choiceParam(params, "sort", ["relevance", "number"] as const);
  const order = choiceParam(params, "order", ["asc", "desc"] as const);
  return {
    query: (params.get("query") ?? "").trim().slice(0, 200),
    page: pageParam(params),
    subjects: listParam(params, "subjects"),
    instructors: instructorsParam(params, "instructors"),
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
