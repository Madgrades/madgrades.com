import type { APIRoute } from "astro";
import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import { apiForRequest } from "../../../api/server/site-api.ts";
import {
  enrollmentByTerm,
  enrollmentFrom,
} from "../../../domain/course/enrollment-history.ts";
import { termSourceMap } from "../../../domain/course/term-source.ts";
import {
  lazyHtmlNotFound,
  lazyHtmlResponse,
  type LazyHtmlLocals,
} from "../../../site/lazy-html-response.ts";
import { citationRowsMarkup } from "../../../ui/source-attribution/citation-rows.ts";
import {
  buildCourseGpaCitations,
  buildCourseGradeCitations,
  buildCourseSourcesBlocks,
  buildEnrollmentCitations,
  courseGpaChartData,
  enrollmentCitationIdPrefix,
  gpaCitationIdPrefix,
  loadScopedCourseFragment,
  nonLetterOnlyTerms,
  type CourseCitationKind,
} from "./course-citations.ts";

function parseKind(raw: string | null): CourseCitationKind | undefined {
  return raw === "grades" ||
    raw === "gpa" ||
    raw === "enrollment" ||
    raw === "sources"
    ? raw
    : undefined;
}

/** Builds the JSON `{ html }` response for a course's deferred per-term citations. */
export async function courseCitationsResponse(
  api: VisitorApi,
  code: string,
  searchParams: URLSearchParams,
  locals: LazyHtmlLocals,
): Promise<Response> {
  const kind = parseKind(searchParams.get("kind"));
  if (kind === undefined) {
    return lazyHtmlNotFound();
  }
  const blockIndex = Number(searchParams.get("block") ?? "0");
  if (kind === "sources" && (!Number.isInteger(blockIndex) || blockIndex < 0)) {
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
  const { chrome, data, scoped } = loaded;
  const instructorName = data.view.instructorOptions.find(
    (i) => i.id === data.view.selection.instructorId,
  )?.name;
  const { gpa, gpaChartTerms } = courseGpaChartData(data.view, instructorName);
  const termSourcesByCode = termSourceMap(data.view.termSources);

  if (kind === "gpa") {
    const citations = buildCourseGpaCitations(
      gpaChartTerms,
      termSourcesByCode,
      data.view.selection.termCode,
    );
    return lazyHtmlResponse(
      citationRowsMarkup(citations, "card", gpaCitationIdPrefix, "grades").html,
      locals,
    );
  }

  if (kind === "enrollment") {
    const offerings = await api.courseEnrollment(data.course.id);
    const enrollment = enrollmentByTerm(offerings, chrome.updatedTermCode);
    const enrollmentShown = enrollmentFrom(enrollment, gpa.terms[0]?.code);
    const citations = buildEnrollmentCitations(
      enrollmentShown,
      termSourceMap(data.view.enrollmentSources),
    );
    return lazyHtmlResponse(
      citationRowsMarkup(
        citations,
        "card",
        enrollmentCitationIdPrefix,
        "instructional",
      ).html,
      locals,
    );
  }

  if (kind === "grades") {
    const courseNonLetterTerms = nonLetterOnlyTerms(
      { instructorId: undefined, termCode: undefined },
      data.courseGrades,
      scoped.effectiveBounds,
    );
    const citations = buildCourseGradeCitations({
      gpaChartTerms,
      courseNonLetterTerms,
      bounds: scoped.effectiveBounds,
      sources: termSourcesByCode,
      termCode: data.view.selection.termCode,
    });
    return lazyHtmlResponse(
      citationRowsMarkup(citations ?? [], "card", undefined, "grades").html,
      locals,
    );
  }

  const blocks = buildCourseSourcesBlocks({
    view: data.view,
    scoped,
    courseGrades: data.courseGrades,
    sources: termSourcesByCode,
  });
  const block = blocks[blockIndex];
  if (block === undefined) {
    return lazyHtmlNotFound();
  }
  return lazyHtmlResponse(
    citationRowsMarkup(block.citations, "sources").html,
    locals,
  );
}

/** Returns deferred per-term citation rows (and inline MathML for `gpa`) as JSON `{ html }`. */
export const GET: APIRoute = ({
  params,
  url,
  request,
  clientAddress,
  locals,
}) =>
  courseCitationsResponse(
    apiForRequest(request, clientAddress, locals.apiTiming),
    params.code ?? "",
    url.searchParams,
    locals,
  );
