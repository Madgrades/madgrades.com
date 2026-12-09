import type {
  CourseSuggestion,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";

/** The searches islands run as people type. */
export interface BrowserApi {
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

/** What the suggestion route answers, by its path segment. */
export type SuggestionKind = "courses" | "instructors" | "subjects";

/** How many suggestions a box shows. */
export const suggestionCount = 8;

/** The route that answers suggestions, on this site's own origin. */
export function suggestionPath(kind: SuggestionKind, query: string): string {
  return `/suggest/${kind}?${new URLSearchParams({ query }).toString()}`;
}

/**
 * The islands' client. It asks this site, which calls the API on the
 * server with the site key and caches answers, so the browser loads no
 * protobuf or gRPC code and the API needs no CORS (docs/DECISIONS.md).
 */
export function createBrowserApi(): BrowserApi {
  async function get<T>(
    kind: SuggestionKind,
    query: string,
    signal: AbortSignal,
  ): Promise<T> {
    const response = await fetch(suggestionPath(kind, query), { signal });
    if (!response.ok) {
      throw new Error(
        `Suggestions failed with status ${String(response.status)}`,
      );
    }
    return (await response.json()) as T;
  }
  return {
    searchCourses: (query, signal) => get("courses", query, signal),
    searchInstructors: (query, signal) => get("instructors", query, signal),
    searchSubjects: (query, signal) => get("subjects", query, signal),
  };
}
