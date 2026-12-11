import type { APIRoute } from "astro";
import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import { apiForRequest } from "../../api/server/site-api.ts";
import type { Course, Subject } from "../../domain/course/course.ts";
import { noGrades, sumGrades } from "../../domain/grades/grades.ts";
import { parseShortlistCodesParam } from "../../domain/shortlist/shortlist.ts";
import type { Term } from "../../domain/terms/term.ts";
import { isCode } from "../../domain/url/entity-path.ts";
import { subjectCode } from "../../domain/url/url-params.ts";
import { renderGradeOgSvg, renderShortlistOgSvg } from "./og-card-svg.ts";
import { ogNotFoundResponse, ogPngResponse } from "./og-renderer.ts";

const emptySelection = {
  instructorId: undefined,
  termCode: undefined,
} as const;

function formatCourseEyebrow(
  course: Pick<Course, "subjectCodes" | "number">,
  latestSubjectCodes: readonly string[],
  subjects: ReadonlyMap<string, Subject>,
): string {
  const codes =
    latestSubjectCodes.length > 0 ? latestSubjectCodes : course.subjectCodes;
  const labels = codes.map(
    (code) => `${subjects.get(code)?.abbreviation ?? code} ${course.number}`,
  );
  if (labels.length === 0) {
    return `COURSE ${course.number}`;
  }
  if (labels.length <= 2) {
    return labels.join(" / ");
  }
  return `${labels[0] ?? ""} + ${labels.length - 1} MORE`;
}

function rangeLabel(
  range: { readonly first: Term; readonly last: Term } | undefined,
): string | undefined {
  if (range === undefined) {
    return undefined;
  }
  return range.first.code === range.last.code
    ? range.first.label
    : `${range.first.label} to ${range.last.label}`;
}

/** Loads and renders the 1200x630 Open Graph PNG for a course code. */
export async function courseOgResponse(
  api: VisitorApi,
  rawCode: string,
): Promise<Response> {
  if (!isCode(rawCode)) {
    return ogNotFoundResponse();
  }
  const [page, subjects] = await Promise.all([
    api.coursePage(rawCode.toLowerCase(), emptySelection, undefined),
    api.subjects(),
  ]);
  if (page === undefined) {
    return ogNotFoundResponse();
  }
  const { course, view } = page.course;
  const svg = renderGradeOgSvg({
    eyebrow: formatCourseEyebrow(course, view.latestSubjectCodes, subjects),
    title: course.title,
    grades: view.cumulative,
    range: rangeLabel(view.range),
  });
  return ogPngResponse(svg);
}

/** Loads and renders the 1200x630 Open Graph PNG for a subject code. */
export async function subjectOgResponse(
  api: VisitorApi,
  rawCode: string,
): Promise<Response> {
  const code = subjectCode(rawCode);
  if (code === undefined) {
    return ogNotFoundResponse();
  }
  const view = await api.subjectPage(code, {
    orderBy: "",
    offset: 0,
    pageSize: 1,
  });
  if (view === undefined) {
    return ogNotFoundResponse();
  }
  const total = view.courses.total;
  const courseCount = `${total} ${total === 1 ? "COURSE" : "COURSES"}`;
  const svg = renderGradeOgSvg({
    eyebrow: `${view.subject.abbreviation} · ${courseCount}`,
    title: view.subject.name,
    grades: view.grades,
    range: rangeLabel(view.range),
  });
  return ogPngResponse(svg);
}

/** Loads and renders the 1200x630 Open Graph PNG for the shortlist page. */
export async function shortlistOgResponse(
  api: VisitorApi,
  coursesParam: string | null,
): Promise<Response> {
  const codes =
    coursesParam === null ? [] : parseShortlistCodesParam(coursesParam);
  if (codes.length > 0) {
    const [pages, subjects] = await Promise.all([
      Promise.all(
        codes.map((code) => api.coursePage(code, emptySelection, undefined)),
      ),
      api.subjects(),
    ]);
    const found = pages.flatMap((page) =>
      page === undefined ? [] : [page.course],
    );
    if (found.length > 0) {
      const labels = found.map(({ course, view }) => {
        const subjectCode =
          view.latestSubjectCodes[0] ?? course.subjectCodes[0] ?? "";
        const abbr = subjects.get(subjectCode)?.abbreviation ?? subjectCode;
        return abbr === "" ? course.number : `${abbr} ${course.number}`;
      });
      const combined = sumGrades(found.map(({ view }) => view.cumulative));
      const countLabel = `${found.length} ${found.length === 1 ? "SAVED COURSE" : "SAVED COURSES"}`;
      const svg = renderShortlistOgSvg({
        eyebrow: `SHORTLIST · ${countLabel}`,
        title: labels.join(", "),
        subtitle: "Compare UW-Madison grade distributions side by side.",
        grades: combined,
      });
      return ogPngResponse(svg);
    }
  }
  const svg = renderShortlistOgSvg({
    eyebrow: "COURSE SHORTLIST",
    title: "Compare UW-Madison Courses",
    subtitle: "Save courses to compare grade distributions side by side.",
    grades: noGrades,
  });
  return ogPngResponse(svg);
}

export const courseOgGet: APIRoute = ({
  params,
  request,
  clientAddress,
  locals,
}) =>
  courseOgResponse(
    apiForRequest(request, clientAddress, locals.apiTiming),
    params.code ?? "",
  );

export const subjectOgGet: APIRoute = ({
  params,
  request,
  clientAddress,
  locals,
}) =>
  subjectOgResponse(
    apiForRequest(request, clientAddress, locals.apiTiming),
    params.code ?? "",
  );

export const shortlistOgGet: APIRoute = ({
  url,
  request,
  clientAddress,
  locals,
}) =>
  shortlistOgResponse(
    apiForRequest(request, clientAddress, locals.apiTiming),
    url.searchParams.get("courses"),
  );
