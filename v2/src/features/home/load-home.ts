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
  readonly nextTerm: Term | undefined;
}

const popularSubjectLimit = 8;

/** Loads popular subjects and term coverage for the home page. */
export async function loadHome(
  api: Pick<VisitorApi, "explorePage" | "subjects" | "terms">,
): Promise<HomeData> {
  const [subjectExplore, subjectsMap, termsMap] = await Promise.all([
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
    api.terms(),
  ]);

  let nextTerm: Term | undefined;
  for (const term of termsMap.values()) {
    if (nextTerm === undefined || term.code > nextTerm.code) {
      nextTerm = term;
    }
  }

  const popularSubjects = subjectExplore.rows
    .slice(0, popularSubjectLimit)
    .map((row) => {
      const abbreviation = subjectsMap.get(row.id)?.abbreviation ?? row.id;
      return {
        code: row.id,
        abbreviation,
        name: row.name,
        href: subjectPath({ code: row.id, name: row.name, abbreviation }),
        graded: row.graded,
        grades: row.grades ?? noGrades,
      };
    });

  return {
    popularSubjects,
    totalSubjects: subjectsMap.size,
    firstTerm: subjectExplore.firstTerm,
    nextTerm,
  };
}
