import type { APIRoute } from "astro";
import { suggestionCount } from "../api/browser/browser-api.ts";
import { apiForRequest } from "../api/server/site-api.ts";
import type { SuggestResult } from "../domain/course/course.ts";
import {
  parseTimeframePreset,
  type TimeframePreset,
} from "../domain/terms/timeframe.ts";
import { majorsForMisspelled } from "../features/search/corrected-majors.ts";
import { localizeCourseSuggestions } from "../features/search/course-suggestions.ts";
import {
  suggestionsFor,
  wantedGroups,
} from "../features/search/labs-suggestions.ts";
import { queryWithinLimits } from "../features/search/search-query.ts";
import { currentLocale } from "../i18n/i18n.ts";
import {
  allTags,
  suggestTags,
} from "../features/search/named-tags/suggest-tags.ts";
import { noStoreCacheControl } from "../site/cache-control.ts";
import { optionalSection } from "../site/optional-section.ts";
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
 * Combined autocomplete suggestions (courses, subjects, instructors, and
 * catalog designation lists and majors for boxes that ask, which only Labs
 * boxes do) in
 * one round-trip, backed by SearchPageService.Suggest. Scopes the top course's
 * preview histogram to the active timeframe preference (`?range=` or
 * `mg_range` cookie) with graceful all-time fallback for retired courses.
 */
export const GET: APIRoute = async ({
  url,
  request,
  clientAddress,
  locals,
}) => {
  const query = queryWithinLimits(
    (url.searchParams.get("query") ?? "").trim().slice(0, 100),
  );
  const limit = parseLimit(url.searchParams.get("limit"));
  const urlRange = parseTimeframePreset(url.searchParams.get("range"));
  const preset: TimeframePreset = urlRange ?? locals.timeframePreset ?? "all";
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  const wanted = wantedGroups(url.searchParams);
  const cookieDriven =
    (urlRange === undefined && preset !== "all") || currentLocale() !== "en";
  // An extra the API can't look up is left out, and marks this `no-store`.
  const response = {
    headers: new Headers({
      "content-type": "application/json",
      "cache-control": cookieDriven
        ? noStoreCacheControl
        : "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
    }),
  };
  const answer: SuggestResult =
    query === ""
      ? { courses: [], subjects: [], instructors: [], designations: [] }
      : await api.suggest(query, limit);
  const raw =
    wanted.majors && query !== "" && answer.majors === undefined
      ? {
          ...answer,
          majors: await optionalSection(
            response,
            "Majors for a misspelled search",
            majorsForMisspelled(api, query),
          ),
        }
      : answer;
  const [scoped, offered] = await Promise.all([
    scopeSuggestPreview(api, raw, preset),
    wanted.designations && query !== ""
      ? optionalSection(
          response,
          "Named tags",
          suggestTags(
            api,
            query,
            { tags: raw.designations, lead: raw.designationsLead === true },
            () => allTags(api),
          ),
        )
      : undefined,
  ]);
  const filtered = suggestionsFor(
    offered === undefined
      ? scoped
      : {
          ...scoped,
          designations: offered.tags,
          designationsLead: offered.lead,
        },
    wanted,
  );
  const found: SuggestResult = {
    ...filtered,
    courses: localizeCourseSuggestions(filtered.courses),
  };
  return new Response(JSON.stringify(found), response);
};
