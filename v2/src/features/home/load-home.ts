import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import { noGrades, type Grades } from "../../domain/grades/grades.ts";
import type { Term } from "../../domain/terms/term.ts";
import { subjectPath } from "../../domain/url/entity-path.ts";

/** One popular department shown in the Browse by subject grid. */
export interface PopularSubject {
  readonly code: string;
  readonly abbreviation: string;
  readonly name: string;
  readonly href: string;
  readonly graded: number;
  readonly grades: Grades;
}

/** Everything the home page renders below the header. */
export interface HomeData {
  readonly popularSubjects: readonly PopularSubject[];
  readonly totalSubjects: number;
  readonly firstTerm: Term | undefined;
}

const popularSubjectLimit = 8;

/** Loads popular subjects and term coverage for the home page. */
export async function loadHome(
  api: Pick<VisitorApi, "explorePage" | "subjects">,
): Promise<HomeData> {
  const [subjectExplore, subjectsMap] = await Promise.all([
    api.explorePage({
      entity: "subject",
      sort: "graded",
      ascending: false,
      subjects: [],
      instructors: [],
      minGraded: undefined,
      minAverageGraded: undefined,
      page: 1,
    }),
    api.subjects(),
  ]);

  const popularSubjects = subjectExplore.rows
    .slice(0, popularSubjectLimit)
    .map((row) => ({
      code: row.id,
      abbreviation: subjectsMap.get(row.id)?.abbreviation ?? row.id,
      name: row.name,
      href: subjectPath(row.id),
      graded: row.graded,
      grades: row.grades ?? noGrades,
    }));

  return {
    popularSubjects,
    totalSubjects: subjectsMap.size,
    firstTerm: subjectExplore.firstTerm,
  };
}
