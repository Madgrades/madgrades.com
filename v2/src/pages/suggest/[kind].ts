import type { APIRoute } from "astro";
import {
  suggestionCount,
  type SuggestionKind,
} from "../../api/browser/browser-api.ts";
import { apiForRequest } from "../../api/server/site-api.ts";
import { offeringOf } from "../../domain/course/course-cues.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import { noStoreCacheControl } from "../../site/cache-control.ts";

const kinds: readonly SuggestionKind[] = ["courses", "instructors", "subjects"];

async function courseSuggestions(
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
  return view.courses.slice(0, suggestionCount).map((card) => ({
    id: card.id,
    code: card.code,
    number: /(\d+)\s*$/.exec(card.codes[0] ?? "")?.[1] ?? "",
    subjectCodes: [],
    codes: card.codes,
    title: card.title,
    grades: card.cues.grades,
    lastTermLabel: card.cues.lastTerm?.label,
    offering: offeringOf(card.cues.recentTerms),
    gradedPerYear: card.cues.gradedPerYear,
  }));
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
        ? await courseSuggestions(api, query)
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
