/**
 * The one conversion from the API's wire messages to the site's models.
 * Everything above the API layer uses the models, never the wire types.
 */
import { guideRequisitesFromWire } from "./requisites-wire.ts";
import {
  offeringOf,
  type CourseCues,
} from "../../domain/course/course-cues.ts";
import type {
  Course as WireCourse,
  CourseOffering as WireCourseOffering,
} from "../../gen/madgrades/v2/course_pb.ts";
import type { OfferingEnrollment } from "../../domain/course/enrollment-history.ts";
import type {
  CatalogDesignations as WireCatalogDesignations,
  CoursePageCourse as WireCoursePageCourse,
  EnrollmentRank as WireEnrollmentRank,
  GpaGradeCounts,
  GpaPoint as WireGpaPoint,
} from "../../gen/madgrades/v2/course_page_pb.ts";
import type {
  CourseGrades as WireCourseGrades,
  GradeDistribution,
  InstructorGrades as WireInstructorGrades,
} from "../../gen/madgrades/v2/grades_pb.ts";
import type {
  ExploreRow as WireExploreRow,
  FilterChoice as WireFilterChoice,
  ShowExplorePageResponse,
} from "../../gen/madgrades/v2/explore_page_pb.ts";
import type { Instructor as WireInstructor } from "../../gen/madgrades/v2/instructor_pb.ts";
import type {
  CourseDesignation,
  MatchedInstructor as WireMatchedInstructor,
  SearchPageCourse,
  SearchPageInstructor,
  ShowSearchPageResponse,
  SuggestResponse,
} from "../../gen/madgrades/v2/search_page_pb.ts";
import type { ShowInstructorPageResponse } from "../../gen/madgrades/v2/instructor_page_pb.ts";
import type { Subject as WireSubject } from "../../gen/madgrades/v2/subject_pb.ts";
import type { ShowSubjectPageResponse } from "../../gen/madgrades/v2/subject_page_pb.ts";
import type { SubjectEnrollment } from "../../domain/subject/subject-enrollment.ts";
import {
  Term_Season,
  type Term as WireTerm,
} from "../../gen/madgrades/v2/term_pb.ts";
import type {
  Course,
  CourseGrades,
  CourseSuggestion,
  Instructor,
  OfferingGrades,
  Subject,
  SuggestResult,
} from "../../domain/course/course.ts";
import type {
  CatalogDesignations,
  DesignationList,
  EnrollmentRank,
} from "../../domain/course/course-tags.ts";
import type { CourseView, GpaPoint } from "../../domain/course/course-view.ts";
import type { TermSource } from "../../domain/course/term-source.ts";
import type {
  CourseCardView,
  ExploreRowView,
  ExploreView,
  FilterChoice,
  MatchedInstructor,
  MatchingInstructor,
  SearchView,
} from "../../domain/listing/list-views.ts";
import type { InstructorView } from "../../domain/instructor/instructor-view.ts";
import {
  courseIdFromOfferingName,
  type InstructorOffering,
} from "../../domain/instructor/instructor-timeline.ts";
import type {
  SubjectCourseRow,
  SubjectView,
} from "../../domain/subject/subject-view.ts";
import {
  gradesFromCounts,
  noGrades,
  type Grades,
} from "../../domain/grades/grades.ts";
import {
  noNonLetterGrades,
  nonLetterFromCounts,
  type NonLetterGrades,
} from "../../domain/grades/non-letter-grades.ts";
import { termCodeOf, type Season, type Term } from "../../domain/terms/term.ts";
import { majorMatchesFromWire } from "./program-wire.ts";

/** The ID in a resource name, such as `266` in `subjects/266`. */
export function idOf(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1);
}

function average(graded: number, reports: number): number {
  return reports === 0 ? 0 : graded / reports;
}

export function gradesFromWire(
  distribution: GradeDistribution | undefined,
): Grades {
  if (distribution === undefined) {
    return noGrades;
  }
  return gradesFromCounts({
    A: distribution.aCount,
    AB: distribution.abCount,
    B: distribution.bCount,
    BC: distribution.bcCount,
    C: distribution.cCount,
    D: distribution.dCount,
    F: distribution.fCount,
  });
}

export function nonLetterFromWire(
  distribution: GradeDistribution | undefined,
): NonLetterGrades {
  if (distribution === undefined) {
    return noNonLetterGrades;
  }
  return nonLetterFromCounts({
    S: distribution.sCount,
    U: distribution.uCount,
    CR: distribution.crCount,
    N: distribution.nCount,
    P: distribution.pCount,
    I: distribution.iCount,
    NW: distribution.nwCount,
    NR: distribution.nrCount,
    Other: distribution.otherCount,
  });
}

export function courseFromWire(course: WireCourse): Course {
  return {
    id: idOf(course.name),
    legacyIds: course.legacyIds.length > 0 ? course.legacyIds : undefined,
    code: course.code,
    number: course.number,
    subjectCodes: course.subjects.map(idOf),
    title: course.title,
    graded: course.graded,
    averageGraded: average(course.graded, course.gradeReports),
    gpa: course.gpa,
  };
}

export function subjectFromWire(subject: WireSubject): Subject {
  const code = idOf(subject.name);
  const name =
    subject.displayName.trim() ||
    subject.abbreviation.trim() ||
    `Subject ${code}`;
  return {
    code,
    name,
    abbreviation: subject.abbreviation,
    graded: subject.graded,
    averageGraded: average(subject.graded, subject.gradeReports),
    gpa: subject.gpa,
  };
}

export function instructorFromWire(instructor: WireInstructor): Instructor {
  return {
    id: idOf(instructor.name),
    code: instructor.code,
    name: instructor.displayName,
    graded: instructor.graded,
    averageGraded: average(instructor.graded, instructor.gradeReports),
    gpa: instructor.gpa,
    grades:
      instructor.grades === undefined
        ? undefined
        : gradesFromWire(instructor.grades),
  };
}

const seasons: Partial<Record<Term_Season, Season>> = {
  [Term_Season.FALL]: "fall",
  [Term_Season.SPRING]: "spring",
  [Term_Season.SUMMER]: "summer",
};

/** A term, or undefined for one the site can't place (no code or season). */
export function termFromWire(term: WireTerm): Term | undefined {
  const code = termCodeOf(term.name);
  const season = seasons[term.season];
  if (code === undefined || season === undefined) {
    return undefined;
  }
  return { code, season, year: term.year, label: term.displayName };
}

export function courseGradesFromWire(grades: WireCourseGrades): CourseGrades {
  const offerings: OfferingGrades[] = [];
  for (const offering of grades.courseOfferings) {
    const termCode = termCodeOf(offering.term);
    if (termCode === undefined) {
      continue;
    }
    offerings.push({
      termCode,
      grades: gradesFromWire(offering.distribution),
      nonLetter: nonLetterFromWire(offering.distribution),
      sections: offering.sections.map((section) => ({
        section: section.section,
        instructorIds: section.instructors.map(idOf),
        grades: gradesFromWire(section.distribution),
        nonLetter: nonLetterFromWire(section.distribution),
      })),
    });
  }
  return {
    total: gradesFromWire(grades.distribution),
    totalNonLetter: nonLetterFromWire(grades.distribution),
    offerings,
    instructors: new Map(
      grades.instructors.map((i) => [
        idOf(i.instructor),
        gradesFromWire(i.distribution),
      ]),
    ),
  };
}

export function gpaGradesFromWire(counts: GpaGradeCounts | undefined): Grades {
  if (counts === undefined) {
    return noGrades;
  }
  return gradesFromCounts({
    A: Number(counts.a),
    AB: Number(counts.ab),
    B: Number(counts.b),
    BC: Number(counts.bc),
    C: Number(counts.c),
    D: Number(counts.d),
    F: Number(counts.f),
  });
}

function gpaPointsFromWire(points: readonly WireGpaPoint[]): GpaPoint[] {
  return points.flatMap((point): GpaPoint[] => {
    const term =
      point.term === undefined ? undefined : termFromWire(point.term);
    if (term === undefined) {
      return [];
    }
    const grades = gpaGradesFromWire(point.grades);
    return grades.kind === "graded"
      ? [{ kind: "graded", term, counts: grades.counts }]
      : [{ kind: "no-grades", term }];
  });
}

/**
 * Wire shape of `madgrades.v2.TermSource`, accepted structurally until the
 * updated api-v2 proto descriptor is synced into `v2/proto/descriptor.binpb`.
 */
export interface WireTermSource {
  readonly termCode: number;
  readonly pdfPageStart: number;
  readonly pdfPageEnd: number;
  readonly cleanCsvLineStart: number;
  readonly cleanCsvLineEnd: number;
  readonly rawCsvLineStart: number;
  readonly rawCsvLineEnd: number;
  readonly pdfUrl: string;
  readonly cleanCsvUrl: string;
  readonly rawCsvUrl: string;
}

export function termSourcesFromWire(
  sources: readonly WireTermSource[] | undefined,
): TermSource[] {
  if (sources === undefined || sources.length === 0) {
    return [];
  }
  return sources.flatMap((source): TermSource[] => {
    if (!Number.isInteger(source.termCode) || source.termCode <= 0) {
      return [];
    }
    return [
      {
        termCode: source.termCode,
        pdfPageStart: source.pdfPageStart,
        pdfPageEnd: source.pdfPageEnd,
        cleanCsvLineStart: source.cleanCsvLineStart,
        cleanCsvLineEnd: source.cleanCsvLineEnd,
        rawCsvLineStart: source.rawCsvLineStart,
        rawCsvLineEnd: source.rawCsvLineEnd,
        pdfUrl: source.pdfUrl,
        cleanCsvUrl: source.cleanCsvUrl,
        rawCsvUrl: source.rawCsvUrl,
      },
    ];
  });
}

/** One course on the course page, as the API's page method shaped it. */
export function coursePageCourseFromWire(
  page: WireCoursePageCourse & {
    readonly termSources?: readonly WireTermSource[] | undefined;
  },
  fallbackTermSources?: readonly WireTermSource[],
): { course: Course; view: CourseView } | undefined {
  if (page.course === undefined) {
    return undefined;
  }
  const term = (wire: WireTerm | undefined) =>
    wire === undefined ? undefined : termFromWire(wire);
  const first = term(page.firstTerm);
  const last = term(page.lastTerm);
  const gpaSeries = gpaPointsFromWire(page.gpaSeries);
  const instructor = page.selection?.instructor ?? "";
  return {
    course: courseFromWire(page.course),
    view: {
      selection: {
        instructorId: instructor === "" ? undefined : idOf(instructor),
        termCode: termCodeOf(page.selection?.term ?? ""),
      },
      instructorOptions: page.instructors.map((i) => ({
        id: idOf(i.instructor),
        name: i.displayName,
        gpa: i.gpa,
        years: { first: i.firstYear, last: i.lastYear },
      })),
      termOptions: page.terms.flatMap((t) => {
        const option = term(t.term);
        return option === undefined ? [] : [{ ...option, gpa: t.gpa }];
      }),
      latestSubjectCodes: page.latestSubjects.map(idOf),
      hasPrerequisitesPage: page.hasPrerequisitesPage,
      requisites: guideRequisitesFromWire(page.requisites),
      laterCourseCount: page.laterCourseCount,
      cumulative: gpaGradesFromWire(page.cumulative),
      grades: gpaGradesFromWire(page.grades),
      range:
        first === undefined || last === undefined ? undefined : { first, last },
      gpaSeries,
      // The API sends the whole course's series only beside an instructor's;
      // otherwise it's the selection's own.
      cumulativeGpaSeries:
        instructor === ""
          ? gpaSeries
          : gpaPointsFromWire(page.cumulativeGpaSeries),
      termSources: termSourcesFromWire(
        page.termSources.length > 0 ? page.termSources : fallbackTermSources,
      ),
      enrollmentSources: termSourcesFromWire(page.enrollmentSources),
      enrollmentRank: enrollmentRankFromWire(page.enrollmentRank),
      designations: designationsFromWire(page.designations),
    },
  };
}

/** A course's place on UW's list of its 100 largest courses, if it's on it. */
export function enrollmentRankFromWire(
  wire: WireEnrollmentRank | undefined,
): EnrollmentRank | undefined {
  return wire === undefined || wire.rank < 1
    ? undefined
    : {
        rank: wire.rank,
        tied: wire.tied,
        students: wire.students,
        academicYear: wire.academicYear,
        url: wire.url,
        archiveUrl: wire.archiveUrl,
      };
}

/** A course's Course Designation line, if the newest Guide prints one. */
export function designationsFromWire(
  wire: WireCatalogDesignations | undefined,
): CatalogDesignations | undefined {
  return wire === undefined || wire.designations.length === 0
    ? undefined
    : {
        designations: wire.designations.map((d) => ({
          category: d.category,
          value: d.value,
          someSections: d.someSections,
          slug: d.slug === "" ? undefined : d.slug,
        })),
        catalogCode: wire.catalogCode,
        academicYear: wire.academicYear,
        archiveUrl: wire.archiveUrl,
        page: wire.page > 0 ? wire.page : undefined,
      };
}

function filterChoiceFromWire(choice: WireFilterChoice): FilterChoice {
  return { id: idOf(choice.resource), label: choice.displayName };
}

/** A course's row cues from a search or explore row's fields. */
function courseCuesFromWire(row: {
  grades?: GradeDistribution | undefined;
  lastTerm?: WireTerm | undefined;
  recentTerms: readonly WireTerm[];
  gradedPerYear: number;
}): CourseCues {
  return {
    grades: gradesFromWire(row.grades),
    lastTerm:
      row.lastTerm === undefined ? undefined : termFromWire(row.lastTerm),
    recentTerms: row.recentTerms
      .map(termFromWire)
      .filter((term) => term !== undefined),
    gradedPerYear: row.gradedPerYear,
  };
}

function exploreRowFromWire(row: WireExploreRow): ExploreRowView {
  const isCourse = row.resource.startsWith("courses/");
  return {
    id: idOf(row.resource),
    code: row.code,
    name: row.displayName,
    codes: row.codes,
    graded: row.graded,
    averageGraded: row.averageGraded,
    gpa: row.gpa,
    grades: row.grades === undefined ? undefined : gradesFromWire(row.grades),
    // A course row's last term goes in its cues; an instructor's or
    // subject's stands alone.
    cues:
      isCourse && row.lastTerm !== undefined
        ? courseCuesFromWire(row)
        : undefined,
    courseCount: row.courseCount,
    lastTerm:
      isCourse || row.lastTerm === undefined
        ? undefined
        : termFromWire(row.lastTerm),
  };
}

export function exploreViewFromWire(
  page: ShowExplorePageResponse,
): ExploreView {
  return {
    rows: page.rows.map(exploreRowFromWire),
    pages: page.pageCount,
    subjects: page.subjects.map(filterChoiceFromWire),
    instructors: page.instructors.map(filterChoiceFromWire),
    firstTerm:
      page.firstTerm === undefined ? undefined : termFromWire(page.firstTerm),
  };
}

function matchedInstructorFromWire(
  instructor: WireMatchedInstructor,
): MatchedInstructor {
  return {
    id: idOf(instructor.instructor),
    code: instructor.code,
    name: instructor.displayName,
    firstYear: instructor.firstYear,
    lastYear: instructor.lastYear,
  };
}

function matchingInstructorFromWire(
  instructor: SearchPageInstructor,
): MatchingInstructor {
  return {
    id: idOf(instructor.instructor),
    code: instructor.code,
    name: instructor.displayName,
    firstTerm:
      instructor.firstTerm === undefined
        ? undefined
        : termFromWire(instructor.firstTerm),
    lastTerm:
      instructor.lastTerm === undefined
        ? undefined
        : termFromWire(instructor.lastTerm),
  };
}

function courseCardFromWire(course: SearchPageCourse): CourseCardView {
  return {
    id: idOf(course.course),
    code: course.code,
    title: course.title,
    codes: course.codes,
    cues: courseCuesFromWire(course),
    ...(course.matchedInstructor === undefined
      ? {}
      : {
          matchedInstructor: matchedInstructorFromWire(
            course.matchedInstructor,
          ),
        }),
    ...(course.termGraded === undefined
      ? {}
      : { termGraded: course.termGraded }),
  };
}

export function searchViewFromWire(page: ShowSearchPageResponse): SearchView {
  return {
    exactMatches: page.exactMatches.map(courseCardFromWire),
    courses: page.courses.map(courseCardFromWire),
    total: page.totalCount,
    pages: page.pageCount,
    subjects: page.subjects.map(filterChoiceFromWire),
    instructors: page.instructors.map(filterChoiceFromWire),
    compareCourse:
      page.compareCourse === undefined
        ? undefined
        : courseCardFromWire(page.compareCourse),
    correctedQuery:
      page.correctedQuery === "" ? undefined : page.correctedQuery,
    matchingInstructors: page.matchingInstructors.map(
      matchingInstructorFromWire,
    ),
    designations: page.designations.map(designationListFromWire),
    allDesignations: page.allDesignations.map(designationListFromWire),
    matchingDesignations: page.matchingDesignations.map(
      designationListFromWire,
    ),
    matchingDesignationsLead: page.matchingDesignationsLead,
    majors: majorMatchesFromWire(page.matchingPrograms),
  };
}

/** A catalog designation's list of courses, as search names it. */
export function designationListFromWire(
  wire: CourseDesignation,
): DesignationList {
  return {
    slug: wire.slug,
    category: wire.category,
    value: wire.value,
    courseCount: wire.courseCount,
  };
}

function courseSuggestionFromWire(course: SearchPageCourse): CourseSuggestion {
  const card = courseCardFromWire(course);
  return {
    id: card.id,
    code: card.code,
    number: /(\d+)\s*$/.exec(card.codes[0] ?? "")?.[1] ?? "",
    subjectCodes: [],
    codes: card.codes,
    title: card.title,
    grades: card.cues.grades,
    lastTerm: card.cues.lastTerm,
    lastTermLabel: card.cues.lastTerm?.label,
    offering: offeringOf(card.cues.recentTerms),
    gradedPerYear: card.cues.gradedPerYear,
    exactMatch: course.exactMatch,
  };
}

function suggestInstructorFromWire(
  instructor: SearchPageInstructor,
): Instructor {
  return {
    id: idOf(instructor.instructor),
    code: instructor.code,
    name: instructor.displayName,
    graded: 0,
    averageGraded: 0,
    gpa: undefined,
  };
}

export function suggestFromWire(response: SuggestResponse): SuggestResult {
  return {
    courses: response.courses.map(courseSuggestionFromWire),
    subjects: response.subjects.map(subjectFromWire),
    instructors: response.instructors.map(suggestInstructorFromWire),
    designations: response.designations.map(designationListFromWire),
    designationsLead: response.designationsLead,
    majors: majorMatchesFromWire(response.programs),
  };
}

/** The instructor page, as the API's page method shaped it. */
export function instructorPageFromWire(
  page: ShowInstructorPageResponse,
): InstructorView | undefined {
  if (page.instructor === undefined) {
    return undefined;
  }
  const first =
    page.firstTerm === undefined ? undefined : termFromWire(page.firstTerm);
  const last =
    page.lastTerm === undefined ? undefined : termFromWire(page.lastTerm);
  return {
    instructor: instructorFromWire(page.instructor),
    grades: gpaGradesFromWire(page.grades),
    range:
      first === undefined || last === undefined ? undefined : { first, last },
    gpaSeries: gpaPointsFromWire(page.gpaSeries),
    courses: page.courses.flatMap((c) =>
      c.course === undefined
        ? []
        : [
            {
              course: courseFromWire(c.course),
              grades: gpaGradesFromWire(c.grades),
              years: { first: c.firstYear, last: c.lastYear },
            },
          ],
    ),
  };
}

/** The subject page from its method's response; undefined without a subject. */
export function subjectPageFromWire(
  page: ShowSubjectPageResponse,
): SubjectView | undefined {
  if (page.subject === undefined) {
    return undefined;
  }
  const first =
    page.firstTerm === undefined ? undefined : termFromWire(page.firstTerm);
  const last =
    page.lastTerm === undefined ? undefined : termFromWire(page.lastTerm);
  const courses = page.courses.map(courseFromWire);
  const courseRows: SubjectCourseRow[] =
    page.courseRows.length > 0
      ? page.courseRows.flatMap((row) =>
          row.course === undefined
            ? []
            : [
                {
                  course: courseFromWire(row.course),
                  codes: row.codes,
                  cues: courseCuesFromWire(row),
                  nonLetter: nonLetterFromWire(row.grades),
                },
              ],
        )
      : courses.map((course) => ({ course, codes: [], cues: undefined }));
  return {
    subject: subjectFromWire(page.subject),
    grades: gpaGradesFromWire(page.grades),
    range:
      first === undefined || last === undefined ? undefined : { first, last },
    gpaSeries: gpaPointsFromWire(page.gpaSeries),
    courses: { items: courses, total: page.totalSize },
    courseRows,
  };
}

/** Course offerings an instructor taught, from GetInstructorGrades. */
export function instructorOfferingsFromWire(
  grades: WireInstructorGrades,
): InstructorOffering[] {
  const offerings: InstructorOffering[] = [];
  for (const offering of grades.courseOfferings) {
    const courseId = courseIdFromOfferingName(offering.courseOffering);
    const termCode = termCodeOf(offering.term);
    if (courseId === undefined || termCode === undefined) {
      continue;
    }
    offerings.push({
      courseId,
      termCode,
      sectionCount: Math.max(1, offering.sections.length),
      grades: gradesFromWire(offering.distribution),
      nonLetter: nonLetterFromWire(offering.distribution),
    });
  }
  return offerings;
}

/** A course offering's term and its sections' enrollment, from ListCourseOfferings. */
export function offeringEnrollmentFromWire(
  offering: WireCourseOffering,
): OfferingEnrollment | undefined {
  const termCode = termCodeOf(offering.term);
  return termCode === undefined
    ? undefined
    : {
        termCode,
        sections: offering.sections.map((section) => ({
          component: section.component,
          enrollment: section.enrollment,
        })),
      };
}

/** A subject's enrollment each term, from ShowSubjectPage with `includeEnrollment`. */
export function subjectEnrollmentFromWire(
  page: ShowSubjectPageResponse,
): SubjectEnrollment {
  return {
    terms: page.enrollmentSeries.flatMap((point) => {
      const termCode =
        point.term === undefined ? undefined : termCodeOf(point.term.name);
      return termCode === undefined
        ? []
        : [{ termCode, students: point.students }];
    }),
    sources: termSourcesFromWire(page.enrollmentSources),
  };
}
