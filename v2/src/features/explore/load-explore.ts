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
import { gpaOf, gradedTotal } from "../../domain/grades/grades.ts";
import { byCode, type Term } from "../../domain/terms/term.ts";
import { queryString } from "../../domain/url/url-params.ts";
import {
  minimumFilter,
  rowsPerPage,
  type ExploreQuery,
  type ExploreSort,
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

const orderBy: Readonly<Record<ExploreSort, string>> = {
  gpa_total: "graded",
  count_avg: "average_graded",
  gpa: "gpa",
};

/**
 * The most subjects one List call's filter can match, as one `OR` group: the
 * API takes 10 restrictions, and the minimums can use 2.
 */
const subjectsPerCall = 8;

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

async function loadRows(
  api: VisitorApi,
  query: ExploreQuery,
): Promise<{ rows: readonly ExploreRow[]; pages: number }> {
  const subjectsPromise = api.subjects();
  const toCourseRow = async (
    course: Course,
    entry: Entry = course,
  ): Promise<ExploreRow> => {
    const subjects = await subjectsPromise;
    return {
      key: course.id,
      name: course.title,
      href: coursePath(course),
      codes: course.subjectCodes.map(
        (c) => `${subjects.get(c)?.abbreviation ?? c} ${course.number}`,
      ),
      ...entry,
    };
  };
  switch (query.entity) {
    case "course": {
      if (query.instructors.length > 0) {
        return paged(
          await instructorCourseRows(api, query, toCourseRow),
          query,
        );
      }
      return listAny(
        (q) => api.listCourses(q),
        subjectFilters(query),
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
        href: `/search${queryString({ subjects: [s.code] })}`,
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

/** The courses a picked instructor taught, with their grades in each. */
async function instructorCourseRows(
  api: VisitorApi,
  query: ExploreQuery,
  toCourseRow: (course: Course, entry: Entry) => Promise<ExploreRow>,
): Promise<ExploreRow[]> {
  const taught = (
    await Promise.all(query.instructors.map((id) => api.taughtCourses(id)))
  ).flatMap((list) => list ?? []);
  const rows = await Promise.all(
    taught.map(async (entry) => {
      const course = await api.course(entry.courseId);
      if (course === undefined || entry.grades.kind === "none") {
        return undefined;
      }
      if (
        query.subjects.length > 0 &&
        !course.subjectCodes.some((s) => query.subjects.includes(s))
      ) {
        return undefined;
      }
      const graded = gradedTotal(entry.grades.counts);
      return toCourseRow(course, {
        graded,
        averageGraded: entry.reports === 0 ? 0 : graded / entry.reports,
        gpa: gpaOf(entry.grades.counts),
      });
    }),
  );
  return rows.filter((row) => row !== undefined);
}

/**
 * The filters for the picked subjects: one `OR` group, so the API pages
 * them, or, past what one call takes, one group per call.
 */
function subjectFilters(query: ExploreQuery): string[] {
  const filters: string[] = [];
  for (let i = 0; i < query.subjects.length; i += subjectsPerCall) {
    const group = query.subjects
      .slice(i, i + subjectsPerCall)
      .map((code) => `subjects:"subjects/${code}"`);
    filters.push(
      group.length === 1 ? group.join("") : `(${group.join(" OR ")})`,
    );
  }
  return filters;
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
  const taught = (await api.taughtCourses(instructorId)) ?? [];
  const courses = await Promise.all(taught.map((t) => api.course(t.courseId)));
  return courses.some(
    (c) => c?.subjectCodes.some((s) => subjects.includes(s)) === true,
  );
}

function withFilter(filter: string, query: ExploreQuery): string {
  return [filter, minimumFilter(query)].filter((f) => f !== "").join(" AND ");
}

function listQuery(filter: string, query: ExploreQuery): ListQuery {
  return {
    filter,
    orderBy: `${orderBy[query.sort]}${query.order === "desc" ? " desc" : ""}`,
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
