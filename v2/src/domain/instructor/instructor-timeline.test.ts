import { noGrades } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import type { InstructorCourse } from "./instructor-view.ts";
import {
  buildInstructorTimeline,
  courseIdFromOfferingName,
  type InstructorOffering,
} from "./instructor-timeline.ts";

const fall24: Term = {
  code: 1252,
  season: "fall",
  year: 2024,
  label: "Fall 2024",
};
const spring25: Term = {
  code: 1254,
  season: "spring",
  year: 2025,
  label: "Spring 2025",
};
const fall25: Term = {
  code: 1262,
  season: "fall",
  year: 2025,
  label: "Fall 2025",
};
const termsByCode = new Map<number, Term>([
  [fall24.code, fall24],
  [spring25.code, spring25],
  [fall25.code, fall25],
]);

function makeCourse(
  id: string,
  number: string,
  title: string,
): InstructorCourse {
  return {
    course: {
      id,
      code: `c-${number}`,
      number,
      subjectCodes: ["266"],
      title,
      graded: 100,
      averageGraded: 50,
      gpa: 3.1,
    },
    grades: noGrades,
    years: { first: 2024, last: 2025 },
  };
}

describe("courseIdFromOfferingName", () => {
  it("extracts the course ID from a course offering resource name", () => {
    expect(
      courseIdFromOfferingName(
        "courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a/offerings/7959b34b-359c-34a8-8133-a8923aa51e94",
      ),
    ).toBe("641b1ff9-9047-3bfe-ada1-1cb95eb9c07a");
    expect(courseIdFromOfferingName("invalid")).toBeUndefined();
  });
});

describe("buildInstructorTimeline", () => {
  it("orders terms newest first and maps offerings to course rows", () => {
    const courses = [
      makeCourse("c1", "577", "Algorithms"),
      makeCourse("c2", "300", "Programming II"),
      makeCourse("c3", "699", "Directed Study"),
    ];
    const offerings: InstructorOffering[] = [
      {
        courseId: "c1",
        termCode: fall24.code,
        sectionCount: 2,
        grades: noGrades,
      },
      {
        courseId: "c1",
        termCode: fall25.code,
        sectionCount: 1,
        grades: noGrades,
      },
      {
        courseId: "c2",
        termCode: spring25.code,
        sectionCount: 3,
        grades: noGrades,
      },
    ];

    const timeline = buildInstructorTimeline(courses, offerings, termsByCode);

    expect(timeline.terms.map((t) => t.code)).toEqual([
      fall25.code,
      spring25.code,
      fall24.code,
    ]);
    expect(timeline.rows.map((r) => r.course.course.id)).toEqual(["c1", "c2"]);
    expect(timeline.rows[0]?.cells.get(fall24.code)?.sectionCount).toBe(2);
    expect(timeline.rows[0]?.cells.get(spring25.code)).toBeUndefined();
    expect(timeline.rows[1]?.cells.get(spring25.code)?.sectionCount).toBe(3);
  });

  it("returns an empty timeline when offerings are empty", () => {
    const timeline = buildInstructorTimeline(
      [makeCourse("c1", "577", "Algorithms")],
      [],
      termsByCode,
    );
    expect(timeline.terms).toEqual([]);
    expect(timeline.rows).toEqual([]);
  });
});
