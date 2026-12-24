import type { Offering } from "../course/course-cues.ts";
import type { Grades } from "../grades/grades.ts";
import {
  allTimeframesAvailable,
  applyTimeframeParams,
  type Timeframe,
  type TimeframeAvailability,
} from "../terms/timeframe.ts";

/** Maximum number of courses kept in a shortlist. */
export const shortlistLimit = 20;

/** Versioned localStorage key for the browser-local shortlist. */
export const shortlistStorageKey = "madgrades.shortlist.v1";

/** Versioned localStorage key for the shortlist comparison layout mode. */
export const shortlistViewStorageKey = "madgrades.shortlistView.v1";

/** Layout mode for the /shortlist comparison view. */
export const shortlistViews = {
  columns: "columns",
  cards: "cards",
} as const;

export type ShortlistView =
  (typeof shortlistViews)[keyof typeof shortlistViews];

/** Parses a stored shortlist layout mode, defaulting to "columns". */
export function parseShortlistView(raw: string | null): ShortlistView {
  return raw === shortlistViews.cards
    ? shortlistViews.cards
    : shortlistViews.columns;
}

/** Parses an explicit `?view=cards|columns` query param, or undefined if absent. */
export function parseShortlistViewParam(
  raw: string | null | undefined,
): ShortlistView | undefined {
  if (raw === shortlistViews.cards || raw === shortlistViews.columns) {
    return raw;
  }
  return undefined;
}

/** Reads an explicit `?view=cards|columns` param from a URL query string. */
export function parseShortlistViewSearch(
  search: string,
): ShortlistView | undefined {
  return parseShortlistViewParam(new URLSearchParams(search).get("view"));
}

/**
 * Whether a course ran in one term. `missing` is a term the course data
 * doesn't cover, with the words that say so in the page's language.
 */
export type ShortlistOfferingCell =
  | { readonly status: "offered" }
  | { readonly status: "not-offered" }
  | { readonly status: "missing"; readonly label: string };

/** One calendar year of a course's offerings, for the comparison grid. */
export interface ShortlistYearOfferings {
  readonly year: number;
  readonly spring: ShortlistOfferingCell;
  readonly summer: ShortlistOfferingCell;
  readonly fall: ShortlistOfferingCell;
}

/**
 * One label of a course's Course Designation line as a shortlist cell shows
 * it, in plain words: "Breadth" and "Humanities", linked to the list of
 * courses with it when the API names one.
 */
export interface ShortlistDesignation {
  readonly label: string;
  readonly value: string;
  readonly href: string | undefined;
}

/** The Guide edition and page a shortlisted course's catalog tags come from. */
export interface ShortlistCatalogSource {
  /** Labelled edition and page in the page's language, e.g. "UW's 2026–27 course catalog, page 811". */
  readonly label: string;
  /** Madgrades' archived copy of the Guide PDF, opened at the page when known. */
  readonly href: string;
}

/** Everything the /shortlist comparison view renders for one saved course. */
export interface ShortlistCourse {
  readonly code: string;
  readonly title: string;
  readonly href: string;
  readonly listings: readonly string[];
  readonly grades: Grades;
  readonly gpa: number | undefined;
  readonly gpaPlace: string | undefined;
  readonly totalGraded: number;
  readonly range: string | undefined;
  /** Quiet fallback notice when the course had no grades in the active timeframe. */
  readonly timeframeFallback?: string | undefined;
  /** Whether 5y and 10y presets have graded data for this course. */
  readonly timeframeAvailability?: TimeframeAvailability | undefined;
  readonly offering: Offering | undefined;
  readonly recentYears: readonly ShortlistYearOfferings[];
  readonly gradedPerYear: number;
  readonly lastTaught: string | undefined;
  readonly level: number | undefined;
  /**
   * The Gen Ed and breadth labels of its Course Designation line in the
   * newest Guide, in printed order (Labs `catalog-tags`); absent when the
   * flag is off or the Guide prints none.
   */
  readonly genEd?: readonly ShortlistDesignation[] | undefined;
  /**
   * Its Level in the newest Guide, such as "Intermediate" (Labs
   * `catalog-tags`); absent when the flag is off or the Guide prints none.
   */
  readonly catalogLevel?: string | undefined;
  /**
   * The Guide edition and page backing `genEd` and `catalogLevel` (Labs
   * `catalog-tags`); absent when the flag is off or no catalog tags are shown.
   */
  readonly catalogSource?: ShortlistCatalogSource | undefined;
}

const courseCodePattern = /^[a-z0-9-]+$/i;

/** Whether `code` has the shape of a Madgrades course code or ID. */
export function isValidCourseCode(code: string): boolean {
  return code.length > 0 && code.length <= 64 && courseCodePattern.test(code);
}

/** Deduplicates, validates and caps a sequence of course codes to the limit. */
export function normalizeShortlistCodes(
  codes: readonly unknown[],
): readonly string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of codes) {
    if (typeof item !== "string") {
      continue;
    }
    const trimmed = item.trim();
    if (!isValidCourseCode(trimmed) || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= shortlistLimit) {
      break;
    }
  }
  return result;
}

/** Parses a `?courses=a,b,c` query parameter into valid unique codes. */
export function parseShortlistCodesParam(
  value: string | null | undefined,
): readonly string[] {
  if (value === null || value === undefined || value.trim() === "") {
    return [];
  }
  return normalizeShortlistCodes(value.slice(0, 2_000).split(","));
}

/** Builds a shareable `/shortlist?courses=...` path for the given codes, optional view, and optional timeframe. */
export function shortlistSharePath(
  codes: readonly string[],
  view?: ShortlistView,
  timeframe?: Timeframe,
): string {
  const valid = normalizeShortlistCodes(codes);
  if (valid.length === 0) {
    return "/shortlist";
  }
  const parts = [`courses=${valid.join(",")}`];
  if (view !== undefined) {
    parts.push(`view=${view}`);
  }
  if (timeframe !== undefined) {
    const tfParams = new URLSearchParams();
    applyTimeframeParams(tfParams, timeframe);
    const tfQuery = tfParams.toString();
    if (tfQuery !== "") {
      parts.push(tfQuery);
    }
  }
  return `/shortlist?${parts.join("&")}`;
}

/** Parses the stored JSON payload from localStorage, ignoring corrupt values. */
export function parseShortlist(raw: string | null): readonly string[] {
  if (raw === null || raw === "") {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("v" in parsed) ||
      parsed.v !== 1 ||
      !("codes" in parsed) ||
      !Array.isArray(parsed.codes)
    ) {
      return [];
    }
    return normalizeShortlistCodes(parsed.codes);
  } catch {
    return [];
  }
}

/** Serializes valid shortlist codes into the versioned storage envelope. */
export function serializeShortlist(codes: readonly string[]): string {
  return JSON.stringify({ v: 1, codes: normalizeShortlistCodes(codes) });
}

/** Adds `code` if valid, not already present, and under the shortlist limit. */
export function addToShortlist(
  codes: readonly string[],
  code: string,
): readonly string[] {
  const trimmed = code.trim();
  if (!isValidCourseCode(trimmed)) {
    return codes;
  }
  if (codes.includes(trimmed) || codes.length >= shortlistLimit) {
    return codes;
  }
  return [...codes, trimmed];
}

/** Removes `code` from the shortlist if present. */
export function removeFromShortlist(
  codes: readonly string[],
  code: string,
): readonly string[] {
  if (!codes.includes(code)) {
    return codes;
  }
  return codes.filter((item) => item !== code);
}

/** Toggles `code` in the shortlist, respecting the maximum capacity. */
export function toggleShortlist(
  codes: readonly string[],
  code: string,
): readonly string[] {
  return codes.includes(code)
    ? removeFromShortlist(codes, code)
    : addToShortlist(codes, code);
}

/**
 * Combined timeframe availability across a shortlist: a preset stays enabled
 * whenever at least one shortlisted course has graded data in that window.
 * Empty shortlists keep all presets enabled.
 */
export function shortlistTimeframeAvailability(
  courses: readonly ShortlistCourse[],
): TimeframeAvailability {
  if (courses.length === 0) {
    return allTimeframesAvailable;
  }
  return {
    has5y: courses.some((c) => c.timeframeAvailability?.has5y ?? true),
    has10y: courses.some((c) => c.timeframeAvailability?.has10y ?? true),
  };
}

/**
 * Builds a direct link from a shortlist course's GPA footnote to that course's
 * `#sources` disclosure, preserving an explicit timeframe parameter (`range=all`,
 * `range=5y`, `range=10y`, or `from`/`to`) so any viewer sees the exact same
 * weighted GPA math and source reports regardless of their timeframe cookie.
 */
export function shortlistCourseSourcesHref(
  courseHref: string,
  timeframe?: Timeframe,
  fellBackToAllTime = false,
): string {
  const effective: Timeframe =
    fellBackToAllTime || timeframe === undefined
      ? { kind: "preset", preset: "all" }
      : timeframe;
  const params = new URLSearchParams();
  applyTimeframeParams(params, effective, { includeExplicitAll: true });
  const query = params.toString();
  return query === ""
    ? `${courseHref}#sources`
    : `${courseHref}?${query}#sources`;
}
