import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Subject } from "../../domain/course/course.ts";
import {
  termReportSource,
  type TermSource,
} from "../../domain/course/term-source.ts";
import {
  gradedTotal,
  noGrades,
  type Grades,
} from "../../domain/grades/grades.ts";
import type { CourseCardView } from "../../domain/listing/list-views.ts";
import { byCode, type Term } from "../../domain/terms/term.ts";
import {
  findTermByParam,
  termPath,
  termSlug,
} from "../../domain/terms/term-slug.ts";
import { courseCanonicalPath } from "../../domain/url/entity-path.ts";
import { queryString } from "../../domain/url/url-params.ts";
import { classifyTermStatus, type TermStatus } from "./load-terms-index.ts";

/** A course row on a `/terms/<slug>` page (no GPA number). */
export interface TermCourseRow {
  readonly code: string;
  readonly title: string;
  readonly codes: readonly string[];
  readonly href: string;
  readonly cues: CourseCardView["cues"];
  /** Its A to F grades in this term; undefined on a term without grades. */
  readonly termGraded: number | undefined;
}

/** A popular subject offered in this term, linking to search filtered by subject + term. */
export interface TermSubjectChip {
  readonly code: string;
  readonly abbreviation: string;
  readonly name: string;
  readonly href: string;
  readonly courseCount: number;
}

/** Adjacent term link for previous/next semester navigation. */
export interface AdjacentTerm {
  readonly term: Term;
  readonly href: string;
}

/** Everything a `/terms/<slug>` page renders. */
export interface TermDetailView {
  readonly term: Term;
  readonly slug: string;
  readonly status: TermStatus;
  readonly grades: Grades;
  readonly termSource: TermSource | undefined;
  readonly totalCourses: number;
  readonly courses: readonly TermCourseRow[];
  readonly popularSubjects: readonly TermSubjectChip[];
  readonly searchAllHref: string;
  readonly previous: AdjacentTerm | undefined;
  readonly next: AdjacentTerm | undefined;
}

export type TermPageResult =
  | { readonly kind: "ok"; readonly view: TermDetailView }
  | { readonly kind: "redirect"; readonly location: string }
  | { readonly kind: "not-found" };

const topCourseLimit = 15;
const popularSubjectLimit = 10;

function subjectPrefixOf(courseCode: string): string {
  return courseCode
    .replace(/\s+\d+[A-Za-z]*$/, "")
    .trim()
    .toUpperCase();
}

function derivePopularSubjects(
  courses: readonly CourseCardView[],
  subjectsMap: ReadonlyMap<string, Subject>,
  termCode: number,
): readonly TermSubjectChip[] {
  const byAbbreviation = new Map<string, Subject>();
  for (const subject of subjectsMap.values()) {
    byAbbreviation.set(subject.abbreviation.trim().toUpperCase(), subject);
  }

  const counts = new Map<string, { subject: Subject; count: number }>();
  for (const course of courses) {
    const seenForCourse = new Set<string>();
    for (const listing of course.codes) {
      const subject = byAbbreviation.get(subjectPrefixOf(listing));
      if (subject === undefined || seenForCourse.has(subject.code)) {
        continue;
      }
      seenForCourse.add(subject.code);
      const existing = counts.get(subject.code);
      if (existing === undefined) {
        counts.set(subject.code, { subject, count: 1 });
      } else {
        existing.count += 1;
      }
    }
  }

  return [...counts.values()]
    .sort((a, b) => b.count - a.count || b.subject.graded - a.subject.graded)
    .slice(0, popularSubjectLimit)
    .map(({ subject, count }) => ({
      code: subject.code,
      abbreviation: subject.abbreviation,
      name: subject.name.trim() === "" ? subject.abbreviation : subject.name,
      href: `/search${queryString({ subjects: [subject.code], term: termCode })}`,
      courseCount: count,
    }));
}

/** Loads a single semester's almanac page, or resolves redirects / 404s. */
export async function loadTermPage(
  api: Pick<VisitorApi, "terms" | "subjects" | "searchPage" | "termGrades">,
  slugParam: string,
  newestGradedCode: number | undefined,
): Promise<TermPageResult> {
  const termsMap = await api.terms();
  const match = findTermByParam(termsMap, slugParam);
  if (match === undefined) {
    return { kind: "not-found" };
  }
  if (!match.canonical) {
    return { kind: "redirect", location: termPath(match.term) };
  }

  const { term } = match;
  const status = classifyTermStatus(term, newestGradedCode);
  const chronological = [...termsMap.values()].sort(byCode);
  const index = chronological.findIndex(
    (candidate) => candidate.code === term.code,
  );
  const prevTerm = index > 0 ? chronological[index - 1] : undefined;
  const nextTerm =
    index >= 0 && index + 1 < chronological.length
      ? chronological[index + 1]
      : undefined;

  const [search, subjectsMap, grades] = await Promise.all([
    api.searchPage({
      query: "",
      subjects: [],
      instructors: [],
      sort: "relevance",
      page: 1,
      compareWith: undefined,
      termCode: term.code,
      offeringPattern: undefined,
    }),
    api.subjects(),
    status === "graded" ? api.termGrades(term.code) : Promise.resolve(noGrades),
  ]);

  // The search lists a graded term's courses most graded in that term first
  // (#728). A term with no grades yet has no such count, so its courses go
  // by how many students they grade a year.
  const totalGraded = (course: CourseCardView): number =>
    course.cues.grades.kind === "graded"
      ? gradedTotal(course.cues.grades.counts)
      : 0;
  const orderedCourses =
    status === "graded"
      ? search.courses
      : [...search.courses].sort(
          (a, b) =>
            b.cues.gradedPerYear - a.cues.gradedPerYear ||
            totalGraded(b) - totalGraded(a),
        );

  const courses: TermCourseRow[] = orderedCourses
    .slice(0, topCourseLimit)
    .map((course) => ({
      code: course.code,
      title: course.title,
      codes: course.codes,
      href: `${courseCanonicalPath(course)}?termCode=${String(term.code)}`,
      cues: course.cues,
      termGraded: status === "graded" ? course.termGraded : undefined,
    }));

  return {
    kind: "ok",
    view: {
      term,
      slug: termSlug(term),
      status,
      grades,
      termSource:
        grades.kind === "graded" ? termReportSource(term.code) : undefined,
      totalCourses: search.total,
      courses,
      popularSubjects: derivePopularSubjects(
        search.courses,
        subjectsMap,
        term.code,
      ),
      searchAllHref: `/search${queryString({ term: term.code })}`,
      previous:
        prevTerm === undefined
          ? undefined
          : { term: prevTerm, href: termPath(prevTerm) },
      next:
        nextTerm === undefined
          ? undefined
          : { term: nextTerm, href: termPath(nextTerm) },
    },
  };
}
