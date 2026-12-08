/**
 * The one conversion from the API's wire messages to the site's models.
 * Everything above the API layer uses the models, never the wire types.
 */
import type { Course as WireCourse } from "../../gen/madgrades/v2/course_pb.ts";
import type {
  CoursePageCourse as WireCoursePageCourse,
  GpaGradeCounts,
  GpaPoint as WireGpaPoint,
} from "../../gen/madgrades/v2/course_page_pb.ts";
import type {
  CourseGrades as WireCourseGrades,
  GradeDistribution,
  InstructorGrades as WireInstructorGrades,
} from "../../gen/madgrades/v2/grades_pb.ts";
import type { Instructor as WireInstructor } from "../../gen/madgrades/v2/instructor_pb.ts";
import type { ShowInstructorPageResponse } from "../../gen/madgrades/v2/instructor_page_pb.ts";
import type { Subject as WireSubject } from "../../gen/madgrades/v2/subject_pb.ts";
import {
  Term_Season,
  type Term as WireTerm,
} from "../../gen/madgrades/v2/term_pb.ts";
import type {
  Course,
  CourseGrades,
  Instructor,
  OfferingGrades,
  Subject,
} from "../../domain/course/course.ts";
import type { CourseView, GpaPoint } from "../../domain/course/course-view.ts";
import type { InstructorView } from "../../domain/instructor/instructor-view.ts";
import {
  gradesFromCounts,
  noGrades,
  sumGrades,
  type Grades,
} from "../../domain/grades/grades.ts";
import { termCodeOf, type Season, type Term } from "../../domain/terms/term.ts";

/** The ID in a resource name, such as `266` in `subjects/266`. */
export function idOf(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1);
}

/** The course ID in a course offering's name, `courses/{id}/offerings/{o}`. */
export function courseIdOfOffering(name: string): string {
  return name.split("/")[1] ?? "";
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

export function courseFromWire(course: WireCourse): Course {
  return {
    id: idOf(course.name),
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
  return {
    code: idOf(subject.name),
    name: subject.displayName,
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
      sections: offering.sections.map((section) => ({
        section: section.section,
        instructorIds: section.instructors.map(idOf),
        grades: gradesFromWire(section.distribution),
      })),
    });
  }
  return {
    total: gradesFromWire(grades.distribution),
    offerings,
    instructors: new Map(
      grades.instructors.map((i) => [
        idOf(i.instructor),
        gradesFromWire(i.distribution),
      ]),
    ),
  };
}

/** One course an instructor taught, with their grades in it. */
export interface TaughtCourse {
  readonly courseId: string;
  readonly grades: Grades;
  readonly reports: number;
}

/** An instructor's grades per course, summing their offerings of each. */
export function taughtCoursesFromWire(
  grades: WireInstructorGrades,
): readonly TaughtCourse[] {
  const byCourse = new Map<string, { grades: Grades[]; reports: number }>();
  for (const offering of grades.courseOfferings) {
    const id = courseIdOfOffering(offering.courseOffering);
    const entry = byCourse.get(id) ?? { grades: [], reports: 0 };
    entry.grades.push(gradesFromWire(offering.distribution));
    entry.reports += offering.sections.length;
    byCourse.set(id, entry);
  }
  return [...byCourse].map(([courseId, entry]) => ({
    courseId,
    grades: sumGrades(entry.grades),
    reports: entry.reports,
  }));
}

function gpaGradesFromWire(counts: GpaGradeCounts | undefined): Grades {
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

/** One course on the course page, as the API's page method shaped it. */
export function coursePageCourseFromWire(
  page: WireCoursePageCourse,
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
    },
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
