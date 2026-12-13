import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { parseShortlistCodesParam } from "../../domain/shortlist/shortlist.ts";
import { resolveTimeframe } from "../../domain/terms/timeframe.ts";
import { isFlagOn } from "../../site/flags/flag-evaluation.ts";
import { loadChrome } from "../../site/load-chrome.ts";
import { loadShortlistCourses } from "./load-shortlist.ts";

/** Returns comparison data for up to 20 course codes as JSON. */
export const GET: APIRoute = async ({
  url,
  request,
  clientAddress,
  locals,
}) => {
  const codes = parseShortlistCodesParam(url.searchParams.get("codes"));
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  const resolved = resolveTimeframe(url.searchParams, locals.timeframePreset);
  const chrome = await loadChrome(api);
  const courses = await loadShortlistCourses(api, codes, {
    currentYear: chrome.updatedYear,
    timeframe: resolved.timeframe,
    anchorTermCode: chrome.updatedTermCode,
    catalogTags: isFlagOn(locals.flags, "catalog-tags"),
  });
  return new Response(JSON.stringify({ courses }), {
    headers: {
      "content-type": "application/json",
      "cache-control": "private, max-age=300",
      vary: "Cookie",
    },
  });
};
