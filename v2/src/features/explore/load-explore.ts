import { coursePath, instructorPath } from "../../domain/url/entity-path.ts";
import type {
  ListPage,
  ListQuery,
  VisitorApi,
} from "../../api/server/madgrades-api.ts";
import type {
  Course,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import { byCode, type Term } from "../../domain/terms/term.ts";
import {
  minimumFilter,
  orderByOf,
  rowsPerPage,
  type ExploreQuery,
} from "./explore-query.ts";

/** One row of the explore table. */
export interface ExploreRow {
  readonly key: string;
  readonly name: string;
  readonly href: string;
  /** A course's subject codes, such as "COMP SCI 577". */
  readonly codes: readonly string[];
  readonly averageGraded: number;
  readonly graded: number;
  readonly gpa: number | undefined;
}

export interface ExploreData {
  readonly rows: readonly ExploreRow[];
  readonly pages: number;
  /** The oldest term the totals count, since they count every term. */
  readonly firstTerm: Term | undefined;
  readonly subjects: ReadonlyMap<string, Subject>;
  readonly instructors: ReadonlyMap<string, Instructor>;
}

/**
 * The most restrictions one List call's filter can have besides the
 * minimums: the API takes 10, and the minimums can use 2.
 */
const restrictionsPerCall = 8;

type Entry = Pick<ExploreRow, "averageGraded" | "graded" | "gpa">;

/**
 * Loads a page of the explore table. Sorting by total grades or GPA pages
 * through the API; sorting by average grades, or combining filters the API
 * can't, reads every matching entry and sorts here. Both are cached.
 */
export async function loadExplore(
  api: VisitorApi,
  query: ExploreQuery,
): Promise<ExploreData> {
  const [subjects, instructors, rows, terms] = await Promise.all([
    api.subjects(),
    api.instructors(query.instructors),
    loadRows(api, query),
    api.terms(),
  ]);
  const firstTerm = [...terms.values()].sort(byCode)[0];
  return { ...rows, firstTerm, subjects, instructors };
}

/** A course's row, with its own totals and codes such as "COMP SCI 577". */
export function courseRow(
  course: Course,
  subjects: ReadonlyMap<string, Subject>,
): ExploreRow {
  return {
    key: course.id,
    name: course.title,
    href: coursePath(course),
    codes: course.subjectCodes.map(
      (c) => `${subjects.get(c)?.abbreviation ?? c} ${course.number}`,
    ),
    averageGraded: course.averageGraded,
    graded: course.graded,
    gpa: course.gpa,
  };
}

async function loadRows(
  api: VisitorApi,
  query: ExploreQuery,
): Promise<{ rows: readonly ExploreRow[]; pages: number }> {
  const subjectsPromise = api.subjects();
  const toCourseRow = async (
    course: Course,
    entry: Entry = course,
  ): Promise<ExploreRow> => ({
    ...courseRow(course, await subjectsPromise),
    ...entry,
  });
  switch (query.entity) {
    case "course": {
      // As v1: the courses the picked instructors taught, in the picked
      // subjects, each with its own totals.
      return listAny(
        (q) => api.listCourses(q),
        courseFilters(query),
        query,
        (c) => c.id,
        (c) => toCourseRow(c),
      );
    }
    case "instructor": {
      const toRow = (i: Instructor): ExploreRow => ({
        key: i.id,
        name: i.name,
        href: instructorPath(i),
        codes: [],
        averageGraded: i.averageGraded,
        graded: i.graded,
        gpa: i.gpa,
      });
      if (query.instructors.length > 0) {
        const picked = [...(await api.instructors(query.instructors)).values()];
        const kept = await Promise.all(
          picked.map(async (i) =>
            (await taughtInAny(api, i.id, query.subjects)) ? [i] : [],
          ),
        );
        return paged(kept.flat().map(toRow), query);
      }
      return listAny(
        (q) => api.listInstructors(q),
        subjectFilters(query),
        query,
        (i) => i.id,
        (i) => Promise.resolve(toRow(i)),
      );
    }
    case "subject": {
      const toRow = (s: Subject): ExploreRow => ({
        key: s.code,
        name: s.name,
        href: `/subjects/${s.code}`,
        codes: [],
        averageGraded: s.averageGraded,
        graded: s.graded,
        gpa: s.gpa,
      });
      return listAny(
        (q) => api.listSubjects(q),
        [],
        query,
        (s) => s.code,
        (s) => Promise.resolve(toRow(s)),
      );
    }
  }
}

/**
 * `values` of a filter field as `OR` groups of up to `size`, such as
 * `(subjects:"subjects/266" OR subjects:"subjects/600")`.
 */
function groups(
  field: string,
  values: readonly string[],
  size: number,
): string[] {
  const filters: string[] = [];
  for (let i = 0; i < values.length; i += size) {
    const group = values
      .slice(i, i + size)
      .map((value) => `${field}:"${field}/${value}"`);
    filters.push(
      group.length === 1 ? group.join("") : `(${group.join(" OR ")})`,
    );
  }
  return filters;
}

/**
 * The filters for the picked subjects: one `OR` group, so the API pages
 * them, or, past what one call takes, one group per call.
 */
function subjectFilters(query: ExploreQuery): string[] {
  return groups("subjects", query.subjects, restrictionsPerCall);
}

/**
 * The filters for courses in any picked subject taught by any picked
 * instructor: one call with a group of each when they fit, else a call for
 * each pair of groups.
 */
function courseFilters(query: ExploreQuery): string[] {
  const size =
    query.subjects.length > 0 && query.instructors.length > 0
      ? restrictionsPerCall / 2
      : restrictionsPerCall;
  const subjects = groups("subjects", query.subjects, size);
  const instructors = groups("instructors", query.instructors, size);
  if (subjects.length === 0 || instructors.length === 0) {
    return [...subjects, ...instructors];
  }
  return subjects.flatMap((s) => instructors.map((i) => `${s} AND ${i}`));
}

/**
 * The entries matching any of `filters` (all entries without one), with the
 * query's minimums. Up to one filter pages through the API, one call per
 * page at any depth; with more, every match is read, merged and paged here.
 */
async function listAny<T>(
  list: (query: ListQuery) => Promise<ListPage<T>>,
  filters: readonly string[],
  query: ExploreQuery,
  keyOf: (item: T) => string,
  toRow: (item: T) => Promise<ExploreRow>,
): Promise<{ rows: readonly ExploreRow[]; pages: number }> {
  if (filters.length > 1) {
    const lists = await Promise.all(
      (filters.length === 0 ? [""] : filters).map((f) =>
        readAll(list, withFilter(f, query)),
      ),
    );
    const seen = new Set<string>();
    const items = lists
      .flat()
      .filter((item) => !seen.has(keyOf(item)) && seen.add(keyOf(item)));
    return paged(await Promise.all(items.map(toRow)), query);
  }
  const page = await list(
    listQuery(withFilter(filters[0] ?? "", query), query),
  );
  return {
    rows: await Promise.all(page.items.map(toRow)),
    pages: pagesOf(page),
  };
}

/** Whether the instructor taught a course listed in any of `subjects`, or there are none. */
async function taughtInAny(
  api: VisitorApi,
  instructorId: string,
  subjects: readonly string[],
): Promise<boolean> {
  if (subjects.length === 0) {
    return true;
  }
  const page = await api.instructorPage(instructorId);
  return (page?.courses ?? []).some((c) =>
    c.course.subjectCodes.some((s) => subjects.includes(s)),
  );
}

function withFilter(filter: string, query: ExploreQuery): string {
  return [filter, minimumFilter(query)].filter((f) => f !== "").join(" AND ");
}

function listQuery(filter: string, query: ExploreQuery): ListQuery {
  return {
    filter,
    orderBy: orderByOf(query.sort, query.order),
    offset: (query.page - 1) * rowsPerPage,
    pageSize: rowsPerPage,
  };
}

function pagesOf(page: ListPage<unknown>): number {
  return Math.max(1, Math.ceil(page.total / rowsPerPage));
}

async function readAll<T>(
  list: (query: ListQuery) => Promise<ListPage<T>>,
  filter: string,
): Promise<T[]> {
  const items: T[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await list({
      filter,
      orderBy: "graded desc",
      offset,
      pageSize: 100,
    });
    items.push(...page.items);
    if (items.length >= page.total || page.items.length === 0) {
      return items;
    }
  }
}

/** Sorts rows here, then takes the page; entries without a GPA sort last. */
export function paged(
  rows: readonly ExploreRow[],
  query: Pick<ExploreQuery, "sort" | "order" | "page">,
): { rows: readonly ExploreRow[]; pages: number } {
  const value = (row: ExploreRow) =>
    query.sort === "gpa"
      ? row.gpa
      : query.sort === "count_avg"
        ? row.averageGraded
        : row.graded;
  const sorted = [...rows].sort((a, b) => {
    const x = value(a);
    const y = value(b);
    if (x === undefined || y === undefined) {
      return x === y ? 0 : x === undefined ? 1 : -1;
    }
    return query.order === "asc" ? x - y : y - x;
  });
  const start = (query.page - 1) * rowsPerPage;
  return {
    rows: sorted.slice(start, start + rowsPerPage),
    pages: Math.max(1, Math.ceil(sorted.length / rowsPerPage)),
  };
}
