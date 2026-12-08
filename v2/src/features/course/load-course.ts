import type {
  CoursePageCourse,
  VisitorApi,
} from "../../api/server/madgrades-api.ts";
import type { Course, Subject } from "../../domain/course/course.ts";
import type {
  CourseSelection,
  CourseView,
} from "../../domain/course/course-view.ts";
import { instructorId } from "../../domain/url/url-params.ts";

/** What a course URL leads to. */
export type CoursePageData =
  | { readonly kind: "not-found" }
  | { readonly kind: "moved"; readonly id: string }
  | {
      readonly kind: "ready";
      readonly course: Course;
      readonly subjects: ReadonlyMap<string, Subject>;
      readonly view: CourseView;
    };

/**
 * Reads `instructorId` and `termCode` from a course URL, as v1 wrote them;
 * with the prefix `course2`, the second compared course's choices.
 */
export function selectionFromUrl(
  params: URLSearchParams,
  prefix = "",
): CourseSelection {
  const name = (field: string) =>
    prefix === ""
      ? field
      : `${prefix}${field.charAt(0).toUpperCase()}${field.slice(1)}`;
  const termCode = Number(params.get(name("termCode")) ?? "");
  return {
    instructorId: instructorId(params.get(name("instructorId")) ?? ""),
    // v1 wrote `termCode=0` for all semesters.
    termCode: Number.isInteger(termCode) && termCode > 0 ? termCode : undefined,
  };
}

const leadingUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/**
 * The course ID in a course URL's path segment. Links pasted into comments
 * often run into the next words ("<id> Hey ever since..."), so a segment
 * that starts with a UUID means that UUID.
 */
export function courseIdFromSegment(segment: string): string {
  return leadingUuid.exec(segment)?.[0] ?? segment;
}

/**
 * Where a course URL goes when its path had text after the course ID, or
 * when it or the course it's compared with used a legacy (v1) ID: the same
 * URL with the current IDs. Undefined when the URL is already right.
 */
export function movedCourseUrl(
  segment: string,
  search: string,
  first: CoursePageData,
  second: CoursePageData | undefined,
): string | undefined {
  const id = courseIdFromSegment(segment);
  const path = `/courses/${first.kind === "moved" ? first.id : id}`;
  if (second?.kind === "moved") {
    const params = new URLSearchParams(search);
    params.set("compareWith", second.id);
    return `${path}?${params.toString()}`;
  }
  return first.kind === "moved" || id !== segment
    ? `${path}${search}`
    : undefined;
}

/**
 * Loads a course page, and the course it's compared with, in one call: the
 * API shapes the view. A legacy (v1) ID loads the course and says where it
 * moved; a compared course that doesn't exist is not found.
 */
export async function loadCourse(
  api: VisitorApi,
  id: string,
  selection: CourseSelection,
  compare:
    { readonly id: string; readonly selection: CourseSelection } | undefined,
): Promise<{ first: CoursePageData; second: CoursePageData | undefined }> {
  const [page, subjects] = await Promise.all([
    api.coursePage(id, selection, compare),
    api.subjects(),
  ]);
  if (page === undefined) {
    return { first: { kind: "not-found" }, second: undefined };
  }
  const data = (
    asked: string,
    course: CoursePageCourse | undefined,
  ): CoursePageData => {
    if (course === undefined) {
      return { kind: "not-found" };
    }
    if (course.course.id !== asked) {
      return { kind: "moved", id: course.course.id };
    }
    return {
      kind: "ready",
      course: course.course,
      subjects,
      view: course.view,
    };
  };
  return {
    first: data(id, page.course),
    second: compare === undefined ? undefined : data(compare.id, page.compared),
  };
}
