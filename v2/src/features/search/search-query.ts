import type { OfferingFilter } from "../../domain/listing/list-views.ts";
import {
  choiceParam,
  courseRefParam,
  instructorsParam,
  listParam,
  pageParam,
  subjectsParam,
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
  readonly levels: readonly CourseLevel[];
  readonly termCode: number | undefined;
  readonly offering: OfferingFilter | undefined;
  /** Catalog designations' slugs, from the API; a course must have all. */
  readonly designations: readonly string[];
}

function levelsParam(params: URLSearchParams): readonly CourseLevel[] {
  const seen = new Set<CourseLevel>();
  for (const raw of listParam(params, "level")) {
    const value = Number(raw);
    const level = courseLevels.find((candidate) => candidate === value);
    if (level !== undefined) {
      seen.add(level);
    }
  }
  return courseLevels.filter((level) => seen.has(level));
}

function parseTermCode(raw: string): number | undefined {
  if (!/^\d{3,4}$/.test(raw)) {
    return undefined;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : undefined;
}

function termCodeParam(params: URLSearchParams): number | undefined {
  const explicit = parseTermCode(
    params.get("term") ?? params.get("termCode") ?? "",
  );
  if (explicit !== undefined) {
    return explicit;
  }
  const offering = params.get("offering") ?? "";
  if (offering.startsWith("term:")) {
    return parseTermCode(offering.slice(5));
  }
  return undefined;
}

/** The most catalog designations one search takes. */
const maxDesignations = 5;

// The API's slugs: a category and a value, each lowercase words and dashes,
// such as `core-gened/social-and-behavioral-science`. Anything else names no
// designation, so it isn't sent.
const designationSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

function designationsParam(params: URLSearchParams): readonly string[] {
  return listParam(params, "designation", Number.MAX_SAFE_INTEGER)
    .filter((slug) => slug.length <= 200 && designationSlug.test(slug))
    .slice(0, maxDesignations);
}

/**
 * Parses a search URL. Instructors the API doesn't know are ignored, as v1
 * ignored them; the API leaves them out of its chips. `designation` is read
 * only with `designations` on (the Labs `catalog-tags` flag) and ignored
 * otherwise.
 */
export function searchQueryFromUrl(
  params: URLSearchParams,
  options: { readonly designations: boolean } = { designations: false },
): SearchQuery {
  const sort = choiceParam(params, "sort", [
    "relevance",
    "number",
    "number_desc",
  ] as const);
  const order = choiceParam(params, "order", ["asc", "desc"] as const);
  return {
    query: (params.get("query") ?? "").trim().slice(0, 200),
    page: pageParam(params),
    subjects: subjectsParam(params, "subjects"),
    instructors: instructorsParam(params, "instructors"),
    sort:
      sort === "number_desc"
        ? "number_desc"
        : sort === "number"
          ? order === "desc"
            ? "number_desc"
            : "number"
          : "relevance",
    compareWith: courseRefParam(params.get("compareWith")),
    levels: levelsParam(params),
    termCode: termCodeParam(params),
    offering: choiceParam(params, "offering", offeringChoices),
    designations: options.designations ? designationsParam(params) : [],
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
