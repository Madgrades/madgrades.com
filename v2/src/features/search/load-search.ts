import type { ListPage, VisitorApi } from "../../api/server/madgrades-api.ts";
import type {
  Course,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import { compareNumbers, type SearchQuery } from "./search-query.ts";

export const resultsPerPage = 10;

/** What the search page shows. */
export interface SearchResults {
  readonly courses: readonly Course[];
  /** How many courses match; `more` when a search found more than it read. */
  readonly total: number;
  readonly more: boolean;
  readonly pages: number;
  readonly subjects: ReadonlyMap<string, Subject>;
  /** The filters' instructors, for their chips. */
  readonly instructors: ReadonlyMap<string, Instructor>;
  readonly compareCourse: Course | undefined;
}

/**
 * Finds the courses for a search. The API's search takes words only, so
 * the subject and instructor filters narrow its best 100 matches; without
 * words, the filters list courses directly. Calls run in parallel.
 */
export async function loadSearch(
  api: VisitorApi,
  query: SearchQuery,
): Promise<SearchResults> {
  const taught = Promise.all(
    query.instructors.map((id) => api.taughtCourses(id)),
  ).then((lists) =>
    query.instructors.length === 0
      ? undefined
      : new Set(lists.flatMap((list) => (list ?? []).map((c) => c.courseId))),
  );
  const [subjects, instructors, taughtIds, compareCourse, found] =
    await Promise.all([
      api.subjects(),
      api.instructors(query.instructors),
      taught,
      query.compareWith === undefined
        ? undefined
        : api.course(query.compareWith),
      taught.then((ids) => find(api, query, ids)),
    ]);
  if (found.kind === "page") {
    const pages = Math.max(1, Math.ceil(found.total / resultsPerPage));
    return {
      courses: found.courses,
      total: found.total,
      more: false,
      pages,
      subjects,
      instructors,
      compareCourse,
    };
  }
  const courses = found.courses.filter(
    (c) =>
      (query.subjects.length === 0 ||
        c.subjectCodes.some((s) => query.subjects.includes(s))) &&
      (taughtIds === undefined || taughtIds.has(c.id)),
  );
  if (query.sort !== "relevance") {
    courses.sort((a, b) => compareNumbers(a.number, b.number));
    if (query.sort === "number_desc") {
      courses.reverse();
    }
  }
  const start = (query.page - 1) * resultsPerPage;
  return {
    courses: courses.slice(start, start + resultsPerPage),
    total: courses.length,
    more: found.kind === "search" && found.more,
    pages: Math.max(1, Math.ceil(courses.length / resultsPerPage)),
    subjects,
    instructors,
    compareCourse,
  };
}

type Found =
  | { kind: "search"; courses: Course[]; more: boolean }
  | { kind: "list"; courses: Course[] }
  | { kind: "page"; courses: readonly Course[]; total: number };

/** The candidates: search matches, a subject's or instructor's courses, or a page of all. */
async function find(
  api: VisitorApi,
  query: SearchQuery,
  taughtIds: ReadonlySet<string> | undefined,
): Promise<Found> {
  if (query.query !== "") {
    const found = await api.searchCourses(query.query);
    return { kind: "search", courses: [...found.courses], more: found.more };
  }
  if (query.subjects.length > 0) {
    const lists = await Promise.all(
      query.subjects.map((code) =>
        allCourses(api, `subjects:"subjects/${code}"`),
      ),
    );
    const seen = new Set<string>();
    return {
      kind: "list",
      courses: lists.flat().filter((c) => !seen.has(c.id) && seen.add(c.id)),
    };
  }
  if (taughtIds !== undefined) {
    const courses = await Promise.all(
      [...taughtIds].map((id) => api.course(id)),
    );
    const found = courses
      .filter((c) => c !== undefined)
      .sort((a, b) => b.graded - a.graded);
    return { kind: "list", courses: found };
  }
  const page: ListPage<Course> = await api.listCourses({
    filter: "",
    orderBy: "graded desc",
    offset: (query.page - 1) * resultsPerPage,
    pageSize: resultsPerPage,
  });
  return { kind: "page", courses: page.items, total: page.total };
}

async function allCourses(api: VisitorApi, filter: string): Promise<Course[]> {
  const first = await api.listCourses({
    filter,
    orderBy: "graded desc",
    offset: 0,
    pageSize: 100,
  });
  const rest = await Promise.all(
    Array.from({ length: Math.ceil(first.total / 100) - 1 }, (_, i) =>
      api.listCourses({
        filter,
        orderBy: "graded desc",
        offset: (i + 1) * 100,
        pageSize: 100,
      }),
    ),
  );
  return [...first.items, ...rest.flatMap((p) => p.items)];
}
