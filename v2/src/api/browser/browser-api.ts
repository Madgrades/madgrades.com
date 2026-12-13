import type {
  CourseSuggestion,
  Instructor,
  Subject,
  SuggestResult,
} from "../../domain/course/course.ts";
import type { TimeframePreset } from "../../domain/terms/timeframe.ts";

/** The searches islands run as people type. */
export interface BrowserApi {
  suggest(
    query: string,
    signal: AbortSignal,
    limit?: number,
    range?: TimeframePreset,
    /** The Labs groups to add; none when left out. */
    groups?: LabsGroups,
  ): Promise<SuggestResult>;
  searchCourses(
    query: string,
    signal: AbortSignal,
  ): Promise<readonly CourseSuggestion[]>;
  searchInstructors(
    query: string,
    signal: AbortSignal,
  ): Promise<readonly Instructor[]>;
  searchSubjects(
    query: string,
    signal: AbortSignal,
  ): Promise<readonly Subject[]>;
}

/** What the per-kind suggestion route answers, by its path segment. */
export type SuggestionKind = "courses" | "instructors" | "subjects";

/** How many suggestions a box shows. */
export const suggestionCount = 8;

/**
 * The parameter a search box adds to `/suggest` when it shows catalog
 * designation lists (Labs, `catalog-tags`). The answer then has its own URL,
 * so a shared cache never hands it to a box without the flag, or the other
 * way around.
 */
export const designationsParam = "lists";

/** The parameter a search box adds to `/suggest` for majors (Labs, `majors`), as `designationsParam` does. */
export const majorsParam = "majors";

/** The groups a search box adds to its suggestions, each behind a Labs flag. */
export interface LabsGroups {
  /** Catalog designation lists (`catalog-tags`). */
  readonly designations: boolean;
  /** Majors (`majors`). */
  readonly majors: boolean;
}

/** The combined suggestion route on this site's own origin. */
export function suggestPath(
  query: string,
  limit?: number,
  range?: TimeframePreset,
  groups?: LabsGroups,
): string {
  const params = new URLSearchParams({ query });
  if (limit !== undefined) {
    params.set("limit", String(limit));
  }
  if (range !== undefined && range !== "all") {
    params.set("range", range);
  }
  // The route adds each Labs group only when its parameter asks.
  if (groups?.designations === true) {
    params.set(designationsParam, "1");
  }
  if (groups?.majors === true) {
    params.set(majorsParam, "1");
  }
  return `/suggest?${params.toString()}`;
}

/** The per-kind suggestion route, kept for entity pickers and existing callers. */
export function suggestionPath(kind: SuggestionKind, query: string): string {
  return `/suggest/${kind}?${new URLSearchParams({ query }).toString()}`;
}

/**
 * The islands' client. It asks this site, which calls the API on the
 * server with the site key and caches answers, so the browser loads no
 * protobuf or gRPC code and the API needs no CORS (docs/DECISIONS.md).
 */
export function createBrowserApi(): BrowserApi {
  async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      throw new Error(
        `Suggestions failed with status ${String(response.status)}`,
      );
    }
    return (await response.json()) as T;
  }
  return {
    suggest: (query, signal, limit, range, groups) =>
      getJson(suggestPath(query, limit, range, groups), signal),
    searchCourses: (query, signal) =>
      getJson(suggestionPath("courses", query), signal),
    searchInstructors: (query, signal) =>
      getJson(suggestionPath("instructors", query), signal),
    searchSubjects: (query, signal) =>
      getJson(suggestionPath("subjects", query), signal),
  };
}
