import type { APIRoute } from "astro";
import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import { apiForRequest } from "../../../api/server/site-api.ts";
import { timeframeQueryParams } from "../../../domain/terms/timeframe.ts";
import { coursePath } from "../../../domain/url/entity-path.ts";
import {
  lazyHtmlNotFound,
  lazyHtmlResponse,
  type LazyHtmlLocals,
} from "../../../site/lazy-html-response.ts";
import { loadScopedCourseFragment } from "../course-page/course-citations.ts";
import {
  initialVisibleInstructors,
  instructorTileLinks,
} from "./instructor-links.ts";
import { buildInstructorSummaries } from "./instructor-summaries.ts";
import { instructorTilesMarkup } from "./instructor-tiles.ts";

/** Builds the JSON `{ html }` response for a course's deferred instructor tiles. */
export async function courseInstructorsResponse(
  api: VisitorApi,
  code: string,
  searchParams: URLSearchParams,
  locals: LazyHtmlLocals,
): Promise<Response> {
  const rawOffset = searchParams.get("offset");
  const offset =
    rawOffset === null ? initialVisibleInstructors : Number(rawOffset);
  if (!Number.isInteger(offset) || offset < 0) {
    return lazyHtmlNotFound();
  }
  const loaded = await loadScopedCourseFragment(
    api,
    code,
    searchParams,
    locals.timeframePreset,
  );
  if (loaded === undefined) {
    return lazyHtmlNotFound();
  }
  const { data, resolved, scoped } = loaded;
  const extraParams = timeframeQueryParams(
    { timeframe: scoped.effectiveTimeframe, source: resolved.source },
    searchParams,
  );
  const instructors = buildInstructorSummaries(
    data.view.instructorOptions,
    data.courseGrades,
    data.view.selection.termCode,
    scoped.effectiveBounds,
  ).slice(offset);
  const { tiles } = instructorTilesMarkup(
    instructors,
    data.view.selection.instructorId,
    instructorTileLinks({
      courseUrl: coursePath(data.course),
      selectedId: data.view.selection.instructorId,
      termCode: data.view.selection.termCode,
      extraParams,
    }),
  );
  return lazyHtmlResponse(tiles.html, locals);
}

/** Returns deferred instructor tiles past `offset` as JSON `{ html }`. */
export const GET: APIRoute = ({
  params,
  url,
  request,
  clientAddress,
  locals,
}) =>
  courseInstructorsResponse(
    apiForRequest(request, clientAddress, locals.apiTiming),
    params.code ?? "",
    url.searchParams,
    locals,
  );
