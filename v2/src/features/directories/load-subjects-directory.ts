import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import { noGrades, type Grades } from "../../domain/grades/grades.ts";
import { subjectPath } from "../../domain/url/entity-path.ts";
import type { Term } from "../../domain/terms/term.ts";
import { sortEntries, type DirectorySort } from "./directory-sort.ts";
import { groupByLetter, type LetterGroup } from "./letter-index.ts";

/** One subject in the A to Z subjects directory (no GPA). */
export interface SubjectDirectoryEntry {
  readonly code: string;
  readonly abbreviation: string;
  readonly name: string;
  readonly href: string;
  readonly graded: number;
  readonly grades: Grades;
  /** How many courses are listed under it, in every term. */
  readonly courseCount: number;
  /** The newest term it had a course in, if any. */
  readonly lastTerm: Term | undefined;
}

/** Everything the `/subjects` directory page renders. */
export interface SubjectsDirectory {
  /** Every subject A to Z under its letter, for the default sort. */
  readonly groups: readonly LetterGroup<SubjectDirectoryEntry>[];
  /** Every subject in the page's sort, for the other sorts' one list. */
  readonly sorted: readonly SubjectDirectoryEntry[];
  readonly total: number;
}

/**
 * Loads all subjects with their grade distributions for mini histograms, their
 * course counts and last terms, A to Z and, for any other sort, in its order.
 * Every underlying API call is cached by data version in `MadgradesApi`.
 */
export async function loadSubjectsDirectory(
  api: Pick<VisitorApi, "subjects" | "explorePage">,
  sort: DirectorySort,
  locale: string,
): Promise<SubjectsDirectory> {
  const baseExplore = {
    entity: "subject" as const,
    sort: "graded" as const,
    ascending: false,
    subjects: [],
    instructors: [],
    minGraded: 0,
    minAverageGraded: 0,
  };
  const [subjectsMap, firstPage] = await Promise.all([
    api.subjects(),
    api.explorePage({ ...baseExplore, page: 1 }),
  ]);
  const restPages =
    firstPage.pages > 1
      ? await Promise.all(
          Array.from({ length: firstPage.pages - 1 }, (_, index) =>
            api.explorePage({ ...baseExplore, page: index + 2 }),
          ),
        )
      : [];
  const rowsByCode = new Map(
    [firstPage, ...restPages].flatMap((page) =>
      page.rows.map((row) => [row.id, row] as const),
    ),
  );
  const entries: SubjectDirectoryEntry[] = [...subjectsMap.values()].map(
    (subject) => {
      const row = rowsByCode.get(subject.code);
      return {
        code: subject.code,
        abbreviation: subject.abbreviation,
        name: subject.name.trim() === "" ? subject.abbreviation : subject.name,
        href: subjectPath(subject),
        graded: subject.graded,
        grades: row?.grades ?? noGrades,
        courseCount: row?.courseCount ?? 0,
        lastTerm: row?.lastTerm,
      };
    },
  );
  return {
    groups: groupByLetter(entries, locale),
    sorted: sort === "name" ? [] : sortEntries(entries, sort, locale),
    total: entries.length,
  };
}
