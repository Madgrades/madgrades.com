import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Grades } from "../../domain/grades/grades.ts";
import type { FilterChoice } from "../../domain/listing/list-views.ts";
import { instructorPath } from "../../domain/url/entity-path.ts";
import { listParam, pageParam } from "../../domain/url/url-params.ts";
import { initialLetter, letterParam, type Letter } from "./letter-index.ts";

/** One instructor in the `/instructors` directory (no GPA). */
export interface InstructorDirectoryEntry {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly href: string;
  readonly graded: number;
  readonly grades: Grades | undefined;
}

/** Parsed URL parameters for `/instructors`. */
export interface InstructorsDirectoryQuery {
  readonly query: string;
  readonly letter: Letter | undefined;
  readonly subjects: readonly string[];
  readonly page: number;
}

/** Everything `/instructors` renders. */
export interface InstructorsDirectory {
  readonly entries: readonly InstructorDirectoryEntry[];
  readonly pages: number;
  readonly subjects: readonly FilterChoice[];
}

const searchPageSize = 25;
const letterFetchLimit = 100;

/** Parses `/instructors` query parameters. */
export function instructorsQueryFromUrl(
  params: URLSearchParams,
): InstructorsDirectoryQuery {
  const query = (params.get("query") ?? "").trim().slice(0, 200);
  return {
    query,
    letter: query === "" ? letterParam(params) : undefined,
    subjects: listParam(params, "subjects"),
    page: pageParam(params),
  };
}

/**
 * Loads a page of the `/instructors` directory:
 * - with a search query: searches instructors by name with pagination
 * - with a letter A to Z: finds instructors for that letter, sorted A to Z
 * - otherwise: pages instructors (optionally filtered by subject) with grade
 *   sparklines, never ordered by GPA.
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
        grades: undefined,
      })),
      pages: hasNext ? query.page + 1 : query.page,
      subjects: [],
    };
  }

  if (query.letter !== undefined) {
    const found = await api.searchInstructors(query.letter, letterFetchLimit, 0);
    const startsWith = found.filter(
      (instructor) => initialLetter(instructor.name) === query.letter,
    );
    const pool = startsWith.length > 0 ? startsWith : found;
    const collator = new Intl.Collator(locale, { sensitivity: "base" });
    const sorted = [...pool].sort((a, b) => collator.compare(a.name, b.name));
    const pages = Math.max(1, Math.ceil(sorted.length / searchPageSize));
    const start = (query.page - 1) * searchPageSize;
    return {
      entries: sorted.slice(start, start + searchPageSize).map((instructor) => ({
        id: instructor.id,
        code: instructor.code,
        name: instructor.name,
        href: instructorPath(instructor),
        graded: instructor.graded,
        grades: undefined,
      })),
      pages,
      subjects: [],
    };
  }

  const explore = await api.explorePage({
    entity: "instructor",
    sort: "graded",
    ascending: false,
    subjects: query.subjects,
    instructors: [],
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
    })),
    pages: explore.pages,
    subjects: explore.subjects,
  };
}
