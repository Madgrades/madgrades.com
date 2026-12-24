import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Instructor } from "../../domain/course/course.ts";
import type { Grades } from "../../domain/grades/grades.ts";
import type { Term } from "../../domain/terms/term.ts";
import type { FilterChoice } from "../../domain/listing/list-views.ts";
import { instructorPath } from "../../domain/url/entity-path.ts";
import {
  instructorsParam,
  listParam,
  pageParam,
} from "../../domain/url/url-params.ts";
import {
  defaultInstructorSort,
  directorySortParam,
  exploreSortOf,
  type DirectorySort,
} from "./directory-sort.ts";
import { instructorsByLetter } from "./instructors-by-letter.ts";
import { letterParam, type Letter } from "./letter-index.ts";

/** One instructor in the `/instructors` directory (no GPA). */
export interface InstructorDirectoryEntry {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly href: string;
  readonly graded: number;
  readonly grades: Grades | undefined;
  /**
   * How many courses they taught and the newest term they taught in, in the
   * sorted list; searches and letters don't have them.
   */
  readonly activity: InstructorActivity | undefined;
}

/** How many courses an instructor taught, and when they last taught. */
export interface InstructorActivity {
  readonly courseCount: number;
  readonly lastTerm: Term | undefined;
}

/** Parsed URL parameters for `/instructors`. */
export interface InstructorsDirectoryQuery {
  readonly query: string;
  readonly letter: Letter | undefined;
  readonly subjects: readonly string[];
  /** Instructor IDs the default listing is limited to, as v1's explore table was. */
  readonly instructors: readonly string[];
  /** The order of the list without a search or letter. */
  readonly sort: DirectorySort;
  readonly page: number;
}

/** Everything `/instructors` renders. */
export interface InstructorsDirectory {
  readonly entries: readonly InstructorDirectoryEntry[];
  readonly pages: number;
  readonly subjects: readonly FilterChoice[];
  readonly instructors: readonly FilterChoice[];
  /** Total matching instructors when known (letter filter or single-page search). */
  readonly total?: number | undefined;
}

const listPageSize = 25;

/** Parses `/instructors` query parameters. */
export function instructorsQueryFromUrl(
  params: URLSearchParams,
): InstructorsDirectoryQuery {
  const query = (params.get("query") ?? params.get("q") ?? "")
    .trim()
    .slice(0, 200);
  return {
    query,
    letter: query === "" ? letterParam(params) : undefined,
    subjects: listParam(params, "subjects"),
    instructors: instructorsParam(params, "instructors"),
    sort: directorySortParam(params, defaultInstructorSort),
    page: pageParam(params),
  };
}

function instructorEntry(instructor: Instructor): InstructorDirectoryEntry {
  return {
    id: instructor.id,
    code: instructor.code,
    name: instructor.name,
    href: instructorPath(instructor),
    graded: instructor.graded,
    grades: instructor.grades,
    activity: undefined,
  };
}

/**
 * Loads a page of the `/instructors` directory:
 * - with a search query: searches instructors by name with pagination
 * - with a letter A to Z: pages every instructor whose name starts with it, A to Z
 * - otherwise: pages instructors (optionally filtered by subject) with grade
 *   sparklines in the query's sort, never ordered by GPA.
 */
export async function loadInstructorsDirectory(
  api: Pick<
    VisitorApi,
    | "searchInstructors"
    | "instructorNameRange"
    | "listInstructors"
    | "explorePage"
  >,
  query: InstructorsDirectoryQuery,
): Promise<InstructorsDirectory> {
  if (query.query !== "") {
    const skip = (query.page - 1) * listPageSize;
    const found = await api.searchInstructors(
      query.query,
      listPageSize + 1,
      skip,
    );
    const hasNext = found.length > listPageSize;
    const slice = found.slice(0, listPageSize);
    return {
      entries: slice.map(instructorEntry),
      pages: hasNext ? query.page + 1 : query.page,
      subjects: [],
      instructors: [],
      total: query.page === 1 && !hasNext ? slice.length : undefined,
    };
  }

  if (query.letter !== undefined) {
    const { items, total } = await instructorsByLetter(
      api,
      query.letter,
      query.page,
      listPageSize,
    );
    return {
      entries: items.map(instructorEntry),
      pages: Math.max(1, Math.ceil(total / listPageSize)),
      subjects: [],
      instructors: [],
      total,
    };
  }

  const explore = await api.explorePage({
    entity: "instructor",
    ...exploreSortOf(query.sort),
    subjects: query.subjects,
    instructors: query.instructors,
    minGraded: 0,
    minAverageGraded: 0,
    page: query.page,
  });
  return {
    entries: explore.rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      href: instructorPath(row),
      graded: row.graded,
      grades: row.grades,
      activity: { courseCount: row.courseCount, lastTerm: row.lastTerm },
    })),
    pages: explore.pages,
    subjects: explore.subjects,
    instructors: explore.instructors,
  };
}
