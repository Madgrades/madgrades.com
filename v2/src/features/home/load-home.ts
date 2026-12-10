import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import {
  gradedTotal,
  noGrades,
  type Grades,
} from "../../domain/grades/grades.ts";
import type { Term } from "../../domain/terms/term.ts";
import { termPath } from "../../domain/terms/term-slug.ts";
import { coursePath, subjectPath } from "../../domain/url/entity-path.ts";
import { termName } from "../../i18n/term-name.ts";
import type { HomeSpecimen } from "./home-hero/select-specimens.ts";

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
  readonly specimens: readonly HomeSpecimen[];
  readonly totalSubjects: number;
  readonly firstTerm: Term | undefined;
  readonly nextTerm: Term | undefined;
}

const popularSubjectLimit = 8;

const specimenSubjectNames = [
  "Mathematics",
  "Chemistry",
  "Computer Sciences",
] as const;

const specimenCourseListings = [
  { listing: "comp-sci-300", label: "COMP SCI 300" },
  { listing: "econ-101", label: "ECON 101" },
  { listing: "psych-202", label: "PSYCH 202" },
  { listing: "music-113", label: "MUSIC 113" },
] as const;

const recentTermProbeLimit = 3;

async function loadCourseSpecimens(
  api: Pick<VisitorApi, "resolveCourseListing" | "courseGrades">,
): Promise<readonly HomeSpecimen[]> {
  const resolved = await Promise.all(
    specimenCourseListings.map(async ({ listing, label }) => {
      const course = await api.resolveCourseListing(listing);
      if (course === undefined) {
        return undefined;
      }
      const grades = await api.courseGrades(course.id);
      if (grades?.total.kind !== "graded") {
        return undefined;
      }
      const graded = gradedTotal(grades.total.counts);
      if (graded <= 0) {
        return undefined;
      }
      const specimen: HomeSpecimen = {
        kind: "course",
        name: label,
        href: coursePath(course),
        graded,
        grades: grades.total,
      };
      return specimen;
    }),
  );
  return resolved.filter((item): item is HomeSpecimen => item !== undefined);
}

async function loadRecentSemesterSpecimen(
  api: Pick<VisitorApi, "termGrades">,
  termsMap: ReadonlyMap<number, Term>,
): Promise<HomeSpecimen | undefined> {
  const candidates = [...termsMap.values()]
    .sort((a, b) => b.code - a.code)
    .slice(0, recentTermProbeLimit);
  if (candidates.length === 0) {
    return undefined;
  }
  const results = await Promise.all(
    candidates.map(async (term) => ({
      term,
      grades: await api.termGrades(term.code),
    })),
  );
  for (const { term, grades } of results) {
    if (grades.kind !== "graded") {
      continue;
    }
    const graded = gradedTotal(grades.counts);
    if (graded > 0) {
      return {
        kind: "semester",
        name: termName(term),
        href: termPath(term),
        graded,
        grades,
      };
    }
  }
  return undefined;
}

/** Loads popular subjects, mixed hero specimens, and term coverage for Home. */
export async function loadHome(
  api: Pick<
    VisitorApi,
    | "explorePage"
    | "subjects"
    | "terms"
    | "resolveCourseListing"
    | "courseGrades"
    | "termGrades"
  >,
): Promise<HomeData> {
  const [subjectExplore, subjectsMap, termsMap, courseSpecimens] =
    await Promise.all([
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
      loadCourseSpecimens(api),
    ]);

  let nextTerm: Term | undefined;
  for (const term of termsMap.values()) {
    if (nextTerm === undefined || term.code > nextTerm.code) {
      nextTerm = term;
    }
  }

  const allExploreSubjects: PopularSubject[] = subjectExplore.rows.map(
    (row) => {
      const abbreviation = subjectsMap.get(row.id)?.abbreviation ?? row.id;
      return {
        code: row.id,
        abbreviation,
        name: row.name,
        href: subjectPath({ code: row.id, name: row.name, abbreviation }),
        graded: row.graded,
        grades: row.grades ?? noGrades,
      };
    },
  );

  const popularSubjects = allExploreSubjects.slice(0, popularSubjectLimit);

  const curatedSubjects: HomeSpecimen[] = [];
  for (const targetName of specimenSubjectNames) {
    const match = allExploreSubjects.find(
      (s) => s.name === targetName && s.grades.kind === "graded",
    );
    if (match !== undefined) {
      curatedSubjects.push({
        kind: "subject",
        name: match.name,
        href: match.href,
        graded: match.graded,
        grades: match.grades,
      });
    }
  }
  const subjectSpecimens: readonly HomeSpecimen[] =
    curatedSubjects.length > 0
      ? curatedSubjects
      : popularSubjects
          .filter((s) => s.grades.kind === "graded")
          .slice(0, specimenSubjectNames.length)
          .map((s) => ({
            kind: "subject",
            name: s.name,
            href: s.href,
            graded: s.graded,
            grades: s.grades,
          }));

  const semesterSpecimen = await loadRecentSemesterSpecimen(api, termsMap);

  const specimens: HomeSpecimen[] = [
    ...subjectSpecimens,
    ...courseSpecimens,
    ...(semesterSpecimen === undefined ? [] : [semesterSpecimen]),
  ];

  return {
    popularSubjects,
    specimens,
    totalSubjects: subjectsMap.size,
    firstTerm: subjectExplore.firstTerm,
    nextTerm,
  };
}
