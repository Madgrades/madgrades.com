import { describe, expect, it } from "vitest";
import type { CourseCues } from "../../domain/course/course-cues.ts";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import type { ExploreRowView } from "../../domain/listing/list-views.ts";
import { loadHome, pickFeaturedCourses } from "./load-home.ts";

const sampleGrades = gradesFromCounts({
  A: 40,
  AB: 20,
  B: 20,
  BC: 8,
  C: 7,
  D: 3,
  F: 2,
});

const sampleCues: CourseCues = {
  grades: sampleGrades,
  lastTerm: { code: 1262, season: "fall", year: 2025, label: "Fall 2025" },
  recentTerms: [{ code: 1262, season: "fall", year: 2025, label: "Fall 2025" }],
  gradedPerYear: 1200,
};

function makeCourseRow(
  id: string,
  code: string,
  courseCode: string,
  name: string,
  withGrades = true,
): ExploreRowView {
  return {
    id,
    code,
    name,
    codes: [courseCode],
    graded: 5000,
    averageGraded: 300,
    gpa: 3.2,
    grades: withGrades ? sampleGrades : noGrades,
    cues: withGrades ? sampleCues : undefined,
  };
}

describe("pickFeaturedCourses", () => {
  it("prioritizes distinct subjects before repeating a department", () => {
    const rows: ExploreRowView[] = [
      makeCourseRow("1", "psya", "PSYCH 202", "Intro to Psychology"),
      makeCourseRow("2", "psyb", "PSYCH 225", "Research Methods"),
      makeCourseRow("3", "ungr", "NURS 100", "Ungraded Course", false),
      makeCourseRow("4", "chema", "CHEM 103", "General Chemistry I"),
      makeCourseRow("5", "matha", "MATH 221", "Calculus 1"),
      makeCourseRow("6", "econa", "ECON 101", "Microeconomics"),
    ];
    const picked = pickFeaturedCourses(rows, 4);
    expect(picked.map((c) => c.primaryCode)).toEqual([
      "PSYCH 202",
      "CHEM 103",
      "MATH 221",
      "ECON 101",
    ]);
  });

  it("fills remaining slots when fewer than four distinct subjects exist", () => {
    const rows: ExploreRowView[] = [
      makeCourseRow("1", "csa", "COMP SCI 300", "Programming II"),
      makeCourseRow("2", "csb", "COMP SCI 400", "Programming III"),
      makeCourseRow("3", "chema", "CHEM 103", "General Chemistry I"),
    ];
    const picked = pickFeaturedCourses(rows, 4);
    expect(picked.map((c) => c.primaryCode)).toEqual([
      "COMP SCI 300",
      "CHEM 103",
      "COMP SCI 400",
    ]);
  });
});

describe("loadHome", () => {
  it("loads featured courses, top 8 popular subjects, and subject count", async () => {
    const subjectRows: ExploreRowView[] = Array.from(
      { length: 10 },
      (_, i) => ({
        id: String(100 + i),
        code: "",
        name: `Subject ${String(i)}`,
        codes: [],
        graded: 10000 - i * 500,
        averageGraded: 100,
        gpa: 3.1,
        grades: sampleGrades,
        cues: undefined,
      }),
    );

    const data = await loadHome({
      explorePage: (request) => {
        if (request.entity === "course") {
          return Promise.resolve({
            rows: [
              makeCourseRow("1", "psya", "PSYCH 202", "Intro to Psychology"),
              makeCourseRow("2", "chema", "CHEM 103", "General Chemistry I"),
            ],
            pages: 1,
            subjects: [],
            instructors: [],
            firstTerm: {
              code: 1972,
              season: "fall",
              year: 1996,
              label: "Fall 1996",
            },
          });
        }
        return Promise.resolve({
          rows: subjectRows,
          pages: 1,
          subjects: [],
          instructors: [],
          firstTerm: undefined,
        });
      },
      subjects: () =>
        Promise.resolve(
          new Map([
            [
              "100",
              {
                code: "100",
                name: "Subject 0",
                abbreviation: "SUBJ A",
                graded: 10000,
                averageGraded: 100,
                gpa: 3.1,
              },
            ],
          ]),
        ),
    });

    expect(data.featuredCourses).toHaveLength(2);
    expect(data.featuredCourses[0]?.href).toBe(
      "/courses/psya/intro-to-psychology",
    );
    expect(data.popularSubjects).toHaveLength(8);
    expect(data.popularSubjects[0]).toMatchObject({
      code: "100",
      abbreviation: "SUBJ A",
      href: "/subjects/100",
      graded: 10000,
    });
    expect(data.totalSubjects).toBe(1);
    expect(data.firstTerm?.label).toBe("Fall 1996");
  });
});
