import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Course, Subject } from "../../domain/course/course.ts";
import {
  buildCourseView,
  type CourseSelection,
  type CourseView,
} from "../../domain/course/course-view.ts";
import type { Term } from "../../domain/terms/term.ts";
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
      readonly newestTerm: Term | undefined;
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

/**
 * Where a course URL goes when it, or the course it's compared with, used a
 * legacy (v1) ID: the same URL with the current IDs. Undefined when neither
 * moved.
 */
export function movedCourseUrl(
  id: string,
  search: string,
  first: CoursePageData,
  second: CoursePageData | undefined,
): string | undefined {
  const path = `/courses/${first.kind === "moved" ? first.id : id}`;
  if (second?.kind === "moved") {
    const params = new URLSearchParams(search);
    params.set("compareWith", second.id);
    return `${path}?${params.toString()}`;
  }
  return first.kind === "moved" ? `${path}${search}` : undefined;
}

/**
 * Loads a course page. Every call runs in parallel; only the instructors'
 * names wait for the grades, which say who taught. A legacy (v1) ID loads
 * the course and says where it moved.
 */
export async function loadCourse(
  api: VisitorApi,
  id: string,
  selection: CourseSelection,
): Promise<CoursePageData> {
  const gradesWithNames = api.courseGrades(id).then(async (grades) => ({
    grades,
    instructors: await api.instructors(
      grades === undefined ? [] : [...grades.instructors.keys()],
    ),
  }));
  const [course, { grades, instructors }, offered, terms, subjects] =
    await Promise.all([
      api.course(id),
      gradesWithNames,
      api.offeredTermCodes(id),
      api.terms(),
      api.subjects(),
    ]);
  if (course === undefined || grades === undefined) {
    return { kind: "not-found" };
  }
  if (course.id !== id) {
    return { kind: "moved", id: course.id };
  }
  const collator = new Intl.Collator("en");
  const view = buildCourseView({
    grades,
    terms,
    instructors,
    offeredTermCodes: offered,
    selection,
    compare: (a, b) => collator.compare(a, b),
  });
  return { kind: "ready", course, subjects, view, newestTerm: newest(terms) };
}

function newest(terms: ReadonlyMap<number, Term>): Term | undefined {
  return [...terms.values()].reduce<Term | undefined>(
    (latest, term) =>
      latest === undefined || term.code > latest.code ? term : latest,
    undefined,
  );
}
