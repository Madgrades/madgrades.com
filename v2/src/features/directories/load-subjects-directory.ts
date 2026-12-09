import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import { noGrades, type Grades } from "../../domain/grades/grades.ts";
import { subjectPath } from "../../domain/url/entity-path.ts";
import { groupByLetter, type LetterGroup } from "./letter-index.ts";

/** One subject in the A to Z subjects directory (no GPA). */
export interface SubjectDirectoryEntry {
  readonly code: string;
  readonly abbreviation: string;
  readonly name: string;
  readonly href: string;
  readonly graded: number;
  readonly grades: Grades;
}

/** Everything the `/subjects` directory page renders. */
export interface SubjectsDirectory {
  readonly groups: readonly LetterGroup<SubjectDirectoryEntry>[];
  readonly total: number;
}

/**
 * Loads all subjects A to Z with their grade distributions for mini histograms.
 * Every underlying API call is cached by data version in `MadgradesApi`.
 */
export async function loadSubjectsDirectory(
  api: Pick<VisitorApi, "subjects" | "explorePage">,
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
  const gradesByCode = new Map<string, Grades>();
  for (const page of [firstPage, ...restPages]) {
    for (const row of page.rows) {
      if (row.grades !== undefined) {
        gradesByCode.set(row.id, row.grades);
      }
    }
  }
  const entries: SubjectDirectoryEntry[] = [...subjectsMap.values()].map(
    (subject) => ({
      code: subject.code,
      abbreviation: subject.abbreviation,
      name: subject.name.trim() === "" ? subject.abbreviation : subject.name,
      href: subjectPath(subject.code),
      graded: subject.graded,
      grades: gradesByCode.get(subject.code) ?? noGrades,
    }),
  );
  return {
    groups: groupByLetter(entries, locale),
    total: entries.length,
  };
}
