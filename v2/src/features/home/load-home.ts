import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { CourseCues } from "../../domain/course/course-cues.ts";
import { noGrades, type Grades } from "../../domain/grades/grades.ts";
import type { ExploreRowView } from "../../domain/listing/list-views.ts";
import type { Term } from "../../domain/terms/term.ts";
import { coursePath, subjectPath } from "../../domain/url/entity-path.ts";

/** One high-enrollment course previewed in the home page hero. */
export interface FeaturedCourse {
  readonly id: string;
  readonly href: string;
  readonly primaryCode: string;
  readonly codes: readonly string[];
  readonly title: string;
  readonly grades: Extract<Grades, { readonly kind: "graded" }>;
  readonly cues: CourseCues;
  readonly graded: number;
}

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
  readonly featuredCourses: readonly FeaturedCourse[];
  readonly popularSubjects: readonly PopularSubject[];
  readonly totalSubjects: number;
  readonly firstTerm: Term | undefined;
}

const featuredLimit = 4;
const popularSubjectLimit = 8;

function subjectPrefix(code: string): string {
  return code.replace(/\s+\d+[A-Za-z]*$/, "").trim();
}

function toFeaturedCourse(row: ExploreRowView): FeaturedCourse | undefined {
  const primaryCode = row.codes[0];
  if (
    row.grades?.kind !== "graded" ||
    row.cues === undefined ||
    primaryCode === undefined
  ) {
    return undefined;
  }
  return {
    id: row.id,
    href: coursePath({ code: row.code, title: row.name }),
    primaryCode,
    codes: row.codes,
    title: row.name,
    grades: row.grades,
    cues: row.cues,
    graded: row.graded,
  };
}

/**
 * Picks up to `count` graded courses for the hero tabs, choosing courses from
 * distinct subjects first before filling remaining slots.
 */
export function pickFeaturedCourses(
  rows: readonly ExploreRowView[],
  count = featuredLimit,
): readonly FeaturedCourse[] {
  const candidates = rows
    .map(toFeaturedCourse)
    .filter((course): course is FeaturedCourse => course !== undefined);
  const picked: FeaturedCourse[] = [];
  const usedIds = new Set<string>();
  const usedSubjects = new Set<string>();

  for (const course of candidates) {
    if (picked.length >= count) {
      break;
    }
    const prefix = subjectPrefix(course.primaryCode);
    if (!usedSubjects.has(prefix)) {
      usedSubjects.add(prefix);
      usedIds.add(course.id);
      picked.push(course);
    }
  }

  for (const course of candidates) {
    if (picked.length >= count) {
      break;
    }
    if (!usedIds.has(course.id)) {
      usedIds.add(course.id);
      picked.push(course);
    }
  }

  return picked;
}

/** Loads featured courses and popular subjects for the home page. */
export async function loadHome(
  api: Pick<VisitorApi, "explorePage" | "subjects">,
): Promise<HomeData> {
  const [courseExplore, subjectExplore, subjectsMap] = await Promise.all([
    api.explorePage({
      entity: "course",
      sort: "graded",
      ascending: false,
      subjects: [],
      instructors: [],
      minGraded: undefined,
      minAverageGraded: undefined,
      page: 1,
    }),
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

  const featuredCourses = pickFeaturedCourses(courseExplore.rows);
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
    featuredCourses,
    popularSubjects,
    totalSubjects: subjectsMap.size,
    firstTerm: courseExplore.firstTerm,
  };
}
