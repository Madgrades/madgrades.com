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
  /**
   * Catalog designations' slugs, from the API: a course needs at least one
   * of each category's, such as Breadth: Humanities or Literature.
   */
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

/**
 * The most catalog designations one search takes: more than the Guide's
 * 36, so the filter can check them all.
 */
const maxDesignations = 40;

// Slugs are lowercase with no slash at the end, so a link that isn't still
// works. The API leaves out the ones it doesn't know, or if it knows none,
// the page says the list doesn't exist.
function designationsParam(params: URLSearchParams): readonly string[] {
  return listParam(params, "designation", Number.MAX_SAFE_INTEGER)
    .map((slug) => slug.trim().toLowerCase().replace(/\/+$/, ""))
    .filter((slug) => slug !== "")
    .slice(0, maxDesignations);
}

/** The API's limits on a search's words (api-v2 `Query::parse`). */
const maxQueryBytes = 200;
const maxQueryWords = 10;
const utf8 = new TextEncoder();

/**
 * The typed words as far as the API takes them: up to its 10th different
 * word, and at most 200 bytes of UTF-8. The API splits words as runs of
 * letters or of digits, so "cs252" is two.
 */
export function queryWithinLimits(text: string): string {
  const seen = new Set<string>();
  let end = text.length;
  for (const match of text.matchAll(/\p{L}+|\p{N}+/gu)) {
    seen.add(match[0].toLowerCase());
    if (seen.size > maxQueryWords) {
      end = match.index;
      break;
    }
  }
  let bytes = 0;
  let kept = "";
  for (const char of text.slice(0, end)) {
    bytes += utf8.encode(char).length;
    if (bytes > maxQueryBytes) {
      break;
    }
    kept += char;
  }
  return kept.trim();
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
    query: queryWithinLimits((params.get("query") ?? "").trim()),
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
