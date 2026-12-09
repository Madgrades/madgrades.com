import type { OfferingFilter } from "../../domain/listing/list-views.ts";
import {
  choiceParam,
  instructorsParam,
  listParam,
  pageParam,
} from "../../domain/url/url-params.ts";

/** How results are sorted, as v1's "Sort by" offered. */
export type SearchSort = "relevance" | "number" | "number_desc";

/** Course levels from the hundreds digit of the course number; 700 is 700+. */
export const courseLevels = [100, 200, 300, 400, 500, 600, 700] as const;
export type CourseLevel = (typeof courseLevels)[number];

/** Offering pattern choices supported by the API. */
export const offeringChoices: readonly OfferingFilter[] = [
  "every-term",
  "fall",
  "spring",
  "summer",
];

/** A search page's request, parsed from URL parameters. */
export interface SearchQuery {
  readonly query: string;
  readonly page: number;
  readonly subjects: readonly string[];
  readonly instructors: readonly string[];
  readonly sort: SearchSort;
  readonly compareWith: string | undefined;
  readonly level: CourseLevel | undefined;
  readonly termCode: number | undefined;
  readonly offering: OfferingFilter | undefined;
}

function levelParam(params: URLSearchParams): CourseLevel | undefined {
  const value = Number(params.get("level") ?? "");
  return courseLevels.find((level) => level === value);
}

function termCodeParam(params: URLSearchParams): number | undefined {
  const raw = params.get("term") ?? "";
  if (!/^\d{4}$/.test(raw)) {
    return undefined;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : undefined;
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
    level: levelParam(params),
    termCode: termCodeParam(params),
    offering: choiceParam(params, "offering", offeringChoices),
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
