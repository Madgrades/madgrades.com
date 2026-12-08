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
  readonly subjects: ReadonlyMap<string, Subject>;
  readonly instructors: ReadonlyMap<string, Instructor>;
}

const orderBy: Readonly<Record<Exclude<ExploreSort, "count_avg">, string>> = {
  gpa_total: "graded",
  gpa: "gpa",
};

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
  const [subjects, instructors, rows] = await Promise.all([
    api.subjects(),
    api.instructors(query.instructors),
    loadRows(api, query),
  ]);
  return { ...rows, subjects, instructors };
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
      href: `/courses/${course.id}`,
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
      const filters = query.subjects.map(
        (code) => `subjects:"subjects/${code}"`,
      );
      if (filters.length > 1 || query.sort === "count_avg") {
        const lists = await Promise.all(
          (filters.length === 0 ? [""] : filters).map((f) =>
            readAll((q) => api.listCourses(q), withFilter(f, query)),
          ),
        );
        const seen = new Set<string>();
        const courses = lists
          .flat()
          .filter((c) => !seen.has(c.id) && seen.add(c.id));
        return paged(
          await Promise.all(courses.map((c) => toCourseRow(c))),
          query,
        );
      }
      const page = await api.listCourses(
        listQuery(withFilter(filters[0] ?? "", query), query),
      );
      return {
        rows: await Promise.all(page.items.map((c) => toCourseRow(c))),
        pages: pagesOf(page),
      };
    }
    case "instructor": {
      const toRow = (i: Instructor): ExploreRow => ({
        key: i.id,
        name: i.name,
        href: `/search${queryString({ instructors: [i.id] })}`,
        codes: [],
        averageGraded: i.averageGraded,
        graded: i.graded,
        gpa: i.gpa,
      });
      if (query.instructors.length > 0) {
        const picked = await api.instructors(query.instructors);
        return paged([...picked.values()].map(toRow), query);
      }
      if (query.sort === "count_avg") {
        const all = await readAll(
          (q) => api.listInstructors(q),
          minimumFilter(query),
        );
        return paged(all.map(toRow), query);
      }
      const page = await api.listInstructors(
        listQuery(minimumFilter(query), query),
      );
      return { rows: page.items.map(toRow), pages: pagesOf(page) };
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
      if (query.sort === "count_avg") {
        const all = await readAll(
          (q) => api.listSubjects(q),
          minimumFilter(query),
        );
        return paged(all.map(toRow), query);
      }
      const page = await api.listSubjects(
        listQuery(minimumFilter(query), query),
      );
      return { rows: page.items.map(toRow), pages: pagesOf(page) };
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

function withFilter(filter: string, query: ExploreQuery): string {
  return [filter, minimumFilter(query)].filter((f) => f !== "").join(" AND ");
}

function listQuery(filter: string, query: ExploreQuery): ListQuery {
  const sort = query.sort === "count_avg" ? "gpa_total" : query.sort;
  return {
    filter,
    orderBy: `${orderBy[sort]}${query.order === "desc" ? " desc" : ""}`,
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
