import type {
  CoursePageCourse,
  VisitorApi,
} from "../../api/server/madgrades-api.ts";
import type {
  Course,
  CourseGrades,
  Subject,
} from "../../domain/course/course.ts";
import type {
  CourseSelection,
  CourseView,
} from "../../domain/course/course-view.ts";
import {
  coursePath,
  isCode,
  isCurrentPath,
  urlLabel,
} from "../../domain/url/entity-path.ts";
import { instructorId } from "../../domain/url/url-params.ts";

/** What a course URL leads to. */
export type CoursePageData =
  | { readonly kind: "not-found" }
  | {
      readonly kind: "ready";
      readonly course: Course;
      readonly subjects: ReadonlyMap<string, Subject>;
      readonly view: CourseView;
      readonly courseGrades?: CourseGrades | undefined;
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

/** Optional baseline overlay requested on a single-course page. */
export type CourseBaseline = "subject" | "5y";

/** Reads `?baseline=subject` or `?baseline=5y` from a course URL; any other value is ignored. */
export function baselineFromUrl(
  params: URLSearchParams,
): CourseBaseline | undefined {
  const raw = params.get("baseline");
  return raw === "subject" || raw === "5y" ? raw : undefined;
}

const leadingUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/** What a course URL's first path segment names. */
export type CourseSegment =
  /** A code, or a v2 or v1 UUID, which the course page method takes. */
  | { readonly kind: "course"; readonly key: string }
  /** A listing such as `psych-202`, which resolves to a course's code. */
  | { readonly kind: "listing"; readonly listing: string }
  | { readonly kind: "not-found" };

/**
 * Parses a course URL's first path segment: a code (any case), a UUID
 * (links pasted into comments often run into the next words, so a segment
 * that starts with a UUID means that UUID), or a listing, letters then a
 * number, such as `psych-202` or `comp sci 577`.
 */
export function parseCourseSegment(segment: string): CourseSegment {
  const uuid = leadingUuid.exec(segment)?.[0];
  if (uuid !== undefined) {
    return { kind: "course", key: uuid.toLowerCase() };
  }
  if (isCode(segment)) {
    return { kind: "course", key: segment.toLowerCase() };
  }
  if (/^[a-z][a-z &-]*\d+$/i.test(segment)) {
    return { kind: "listing", listing: segment };
  }
  return { kind: "not-found" };
}

/** A course URL's parts: its first segment, the rest, and its query. */
export interface CourseUrl {
  readonly segment: string;
  /** The rest of the path, the label; empty without one. */
  readonly label: string;
  /** The query string, with its `?`, or empty. */
  readonly search: string;
}

/**
 * Where a course URL moves to (301), or undefined when it's already right:
 * the course's labelled path when the URL used a UUID, a retired code or
 * anything but the current label, and the compared course's current code
 * in `compareWith`. The query is kept.
 */
export function movedCourseUrl(
  url: CourseUrl,
  course: Pick<Course, "code" | "title">,
  compared: Pick<Course, "code"> | undefined,
): string | undefined {
  const params = new URLSearchParams(url.search);
  const comparedMoved =
    compared !== undefined && params.get("compareWith") !== compared.code;
  if (comparedMoved) {
    params.set("compareWith", compared.code);
  }
  if (
    !comparedMoved &&
    isCurrentPath(url.segment, url.label, course.code, urlLabel(course.title))
  ) {
    return undefined;
  }
  const query = params.toString();
  return `${coursePath(course)}${query === "" ? "" : `?${query}`}`;
}

/**
 * Where a listing URL such as `/courses/psych-202` goes (302): the course
 * listed that way most recently, or a search for the listing when none was.
 * A redirect, not a permanent one, since a listing can later name another
 * course.
 */
export async function listingUrl(
  api: VisitorApi,
  listing: string,
  search: string,
): Promise<string> {
  const course = await api.resolveCourseListing(listing);
  if (course === undefined) {
    const text = listing.replaceAll("-", " ");
    return `/search?${new URLSearchParams({ query: text }).toString()}`;
  }
  return `${coursePath(course)}${search}`;
}

/**
 * Loads a course page, and the course it's compared with, in one call: the
 * API shapes the view. `id` and the compared ID may each be a code, a
 * retired code or a UUID; the courses come back with their current codes.
 * A compared course that doesn't exist is not found.
 */
export async function loadCourse(
  api: VisitorApi,
  id: string,
  selection: CourseSelection,
  compare:
    { readonly id: string; readonly selection: CourseSelection } | undefined,
): Promise<{ first: CoursePageData; second: CoursePageData | undefined }> {
  const [page, subjects, courseGrades] = await Promise.all([
    api.coursePage(id, selection, compare),
    api.subjects(),
    compare === undefined ? api.courseGrades(id) : Promise.resolve(undefined),
  ]);
  if (page === undefined) {
    return { first: { kind: "not-found" }, second: undefined };
  }
  const data = (
    course: CoursePageCourse | undefined,
    grades: CourseGrades | undefined,
  ): CoursePageData =>
    course === undefined
      ? { kind: "not-found" }
      : {
          kind: "ready",
          course: course.course,
          subjects,
          view: course.view,
          courseGrades: grades,
        };
  return {
    first: data(page.course, courseGrades),
    second: compare === undefined ? undefined : data(page.compared, undefined),
  };
}
