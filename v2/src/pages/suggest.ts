import type { APIRoute } from "astro";
import { suggestionCount } from "../api/browser/browser-api.ts";
import { apiForRequest } from "../api/server/site-api.ts";
import type { SuggestResult } from "../domain/course/course.ts";

const maxLimit = 10;

function parseLimit(raw: string | null): number {
  if (raw === null || raw === "") {
    return suggestionCount;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return suggestionCount;
  }
  return Math.min(parsed, maxLimit);
}

/**
 * Combined autocomplete suggestions (courses, subjects, instructors) in one
 * round-trip, backed by SearchPageService.Suggest.
 */
export const GET: APIRoute = async ({
  url,
  request,
  clientAddress,
  locals,
}) => {
  const query = (url.searchParams.get("query") ?? "").trim().slice(0, 100);
  const limit = parseLimit(url.searchParams.get("limit"));
  const found: SuggestResult =
    query === ""
      ? { courses: [], subjects: [], instructors: [] }
      : await apiForRequest(request, clientAddress, locals.apiTiming).suggest(
          query,
          limit,
        );
  return new Response(JSON.stringify(found), {
    headers: {
      "content-type": "application/json",
      "cache-control":
        "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
};
