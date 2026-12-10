import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { parseShortlistCodesParam } from "../../domain/shortlist/shortlist.ts";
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
  const courses = await loadShortlistCourses(api, codes);
  return new Response(JSON.stringify({ courses }), {
    headers: {
      "content-type": "application/json",
      "cache-control": "private, max-age=300",
    },
  });
};
