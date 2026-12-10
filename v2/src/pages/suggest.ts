import type { APIRoute } from "astro";
import { suggestionCount } from "../api/browser/browser-api.ts";
import { apiForRequest } from "../api/server/site-api.ts";
import type { SuggestResult } from "../domain/course/course.ts";
import {
  parseTimeframePreset,
  type TimeframePreset,
} from "../domain/terms/timeframe.ts";
import { noStoreCacheControl } from "../site/cache-control.ts";
import { scopeSuggestPreview } from "../site/suggest-timeframe.ts";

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
 * round-trip, backed by SearchPageService.Suggest. Scopes the top course's
 * preview histogram to the active timeframe preference (`?range=` or
 * `mg_range` cookie) with graceful all-time fallback for retired courses.
 */
export const GET: APIRoute = async ({
  url,
  request,
  clientAddress,
  locals,
}) => {
  const query = (url.searchParams.get("query") ?? "").trim().slice(0, 100);
  const limit = parseLimit(url.searchParams.get("limit"));
  const urlRange = parseTimeframePreset(url.searchParams.get("range"));
  const preset: TimeframePreset = urlRange ?? locals.timeframePreset ?? "all";
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  const raw: SuggestResult =
    query === ""
      ? { courses: [], subjects: [], instructors: [] }
      : await api.suggest(query, limit);
  const found = await scopeSuggestPreview(api, raw, preset);
  const cookieDriven = urlRange === undefined && preset !== "all";
  return new Response(JSON.stringify(found), {
    headers: {
      "content-type": "application/json",
      "cache-control": cookieDriven
        ? noStoreCacheControl
        : "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
};
