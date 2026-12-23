import type { APIRoute } from "astro";
import {
  suggestionCount,
  type SuggestionKind,
} from "../../api/browser/browser-api.ts";
import { apiForRequest } from "../../api/server/site-api.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import { courseSuggestions } from "../../features/search/course-suggestions.ts";
import { currentLocale } from "../../i18n/i18n.ts";
import { noStoreCacheControl } from "../../site/cache-control.ts";

const kinds: readonly SuggestionKind[] = ["courses", "instructors", "subjects"];

async function searchSuggestions(
  api: ReturnType<typeof apiForRequest>,
  query: string,
): Promise<readonly CourseSuggestion[]> {
  const view = await api.searchPage({
    query,
    subjects: [],
    instructors: [],
    sort: "relevance",
    page: 1,
    compareWith: undefined,
  });
  return courseSuggestions(view, suggestionCount);
}

/**
 * Suggestions for the search boxes, as JSON. The answer depends only on
 * the URL, so Cloudflare caches it like a page.
 */
export const GET: APIRoute = async ({
  params,
  url,
  request,
  clientAddress,
  locals,
}) => {
  const kind = kinds.find((k) => k === params.kind);
  const query = (url.searchParams.get("query") ?? "").trim().slice(0, 100);
  if (kind === undefined) {
    return new Response(null, {
      status: 404,
      headers: { "cache-control": noStoreCacheControl },
    });
  }
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  const found =
    query === ""
      ? []
      : kind === "courses"
        ? await searchSuggestions(api, query)
        : kind === "instructors"
          ? await api.searchInstructors(query, suggestionCount)
          : await api.searchSubjects(query, suggestionCount);
  const localizedCourses = kind === "courses" && currentLocale() !== "en";
  return new Response(JSON.stringify(found), {
    headers: {
      "content-type": "application/json",
      "cache-control": localizedCourses
        ? noStoreCacheControl
        : "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
};
