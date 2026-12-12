import type { VisitorApi } from "../../api/server/madgrades-api.ts";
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
import {
  alphabet,
  initialLetter,
  letterParam,
  type Letter,
} from "./letter-index.ts";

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

const searchPageSize = 25;
const letterPrefixLimit = 25;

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

/**
 * Loads a page of the `/instructors` directory:
 * - with a search query: searches instructors by name with pagination
 * - with a letter A to Z: finds instructors for that letter, sorted A to Z
 * - otherwise: pages instructors (optionally filtered by subject) with grade
 *   sparklines in the query's sort, never ordered by GPA.
 */
export async function loadInstructorsDirectory(
  api: Pick<VisitorApi, "searchInstructors" | "explorePage">,
  query: InstructorsDirectoryQuery,
  locale: string,
): Promise<InstructorsDirectory> {
  if (query.query !== "") {
    const skip = (query.page - 1) * searchPageSize;
    const found = await api.searchInstructors(
      query.query,
      searchPageSize + 1,
      skip,
    );
    const hasNext = found.length > searchPageSize;
    const slice = found.slice(0, searchPageSize);
    return {
      entries: slice.map((instructor) => ({
        id: instructor.id,
        code: instructor.code,
        name: instructor.name,
        href: instructorPath(instructor),
        graded: instructor.graded,
        grades: instructor.grades,
        activity: undefined,
      })),
      pages: hasNext ? query.page + 1 : query.page,
      subjects: [],
      instructors: [],
      total: query.page === 1 && !hasNext ? slice.length : undefined,
    };
  }

  if (query.letter !== undefined) {
    // api-v2 treats a lone 1-letter query as a whole-word match (so "Z" only
    // matches middle initials), while 2-letter queries run as FTS5 prefixes.
    // Querying the letter plus each 2-letter prefix finds every leading-letter
    // match, cached per data version by MadgradesApi.
    const prefixes = [
      query.letter,
      ...alphabet.map((second) => `${query.letter}${second}`),
    ];
    const batches = await Promise.all(
      prefixes.map((prefix) =>
        api.searchInstructors(prefix, letterPrefixLimit, 0),
      ),
    );
    const seen = new Set<string>();
    const startsWith = [];
    for (const batch of batches) {
      for (const instructor of batch) {
        if (
          initialLetter(instructor.name) === query.letter &&
          !seen.has(instructor.id)
        ) {
          seen.add(instructor.id);
          startsWith.push(instructor);
        }
      }
    }
    const collator = new Intl.Collator(locale, { sensitivity: "base" });
    const sorted = [...startsWith].sort((a, b) =>
      collator.compare(a.name, b.name),
    );
    const pages = Math.max(1, Math.ceil(sorted.length / searchPageSize));
    const start = (query.page - 1) * searchPageSize;
    return {
      entries: sorted
        .slice(start, start + searchPageSize)
        .map((instructor) => ({
          id: instructor.id,
          code: instructor.code,
          name: instructor.name,
          href: instructorPath(instructor),
          graded: instructor.graded,
          grades: instructor.grades,
          activity: undefined,
        })),
      pages,
      subjects: [],
      instructors: [],
      total: sorted.length,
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
