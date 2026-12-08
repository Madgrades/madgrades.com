import type { APIRoute } from "astro";
import {
  suggestionCount,
  type SuggestionKind,
} from "../../api/browser/browser-api.ts";
import { apiForRequest } from "../../api/server/site-api.ts";

const kinds: readonly SuggestionKind[] = ["courses", "instructors", "subjects"];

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
    return new Response(null, { status: 404 });
  }
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  const found =
    query === ""
      ? []
      : kind === "courses"
        ? (
            await api.searchCourses(query, {
              filter: "",
              orderBy: "",
              offset: 0,
              pageSize: suggestionCount,
            })
          ).items
        : kind === "instructors"
          ? await api.searchInstructors(query, suggestionCount)
          : await api.searchSubjects(query, suggestionCount);
  return new Response(JSON.stringify(found), {
    headers: {
      "content-type": "application/json",
      "cache-control":
        "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
};
