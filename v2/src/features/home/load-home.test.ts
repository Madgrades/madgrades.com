import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import type { ExploreRowView } from "../../domain/listing/list-views.ts";
import { loadHome } from "./load-home.ts";

const sampleGrades = gradesFromCounts({
  A: 40,
  AB: 20,
  B: 20,
  BC: 8,
  C: 7,
  D: 3,
  F: 2,
});

describe("loadHome", () => {
  it("loads top 8 popular subjects, mixed entity specimens, and term coverage", async () => {
    const subjectNames = [
      "Mathematics",
      "Chemistry",
      "Computer Sciences",
      "Subject 3",
      "Subject 4",
      "Subject 5",
      "Subject 6",
      "Subject 7",
      "Subject 8",
      "Subject 9",
    ];
    const subjectRows: ExploreRowView[] = subjectNames.map((name, i) => ({
      id: String(100 + i),
      code: "",
      name,
      codes: [],
      graded: 10000 - i * 500,
      averageGraded: 100,
      gpa: 3.1,
      grades: sampleGrades,
      cues: undefined,
      courseCount: 0,
      lastTerm: undefined,
    }));

    const data = await loadHome({
      explorePage: () =>
        Promise.resolve({
          rows: subjectRows,
          pages: 1,
          subjects: [],
          instructors: [],
          firstTerm: {
            code: 1972,
            season: "fall",
            year: 1996,
            label: "Fall 1996",
          },
        }),
      subjects: () =>
        Promise.resolve(
          new Map([
            [
              "100",
              {
                code: "100",
                name: "Mathematics",
                abbreviation: "MATH",
                graded: 10000,
                averageGraded: 100,
                gpa: 3.1,
              },
            ],
          ]),
        ),
      terms: () =>
        Promise.resolve(
          new Map([
            [
              1264,
              {
                code: 1264,
                season: "spring",
                year: 2026,
                label: "Spring 2026",
              },
            ],
            [
              1272,
              {
                code: 1272,
                season: "fall",
                year: 2026,
                label: "Fall 2026",
              },
            ],
          ]),
        ),
      resolveCourseListing: (listing) =>
        listing === "comp-sci-300"
          ? Promise.resolve({
              id: "cs300",
              code: "cs300",
              title: "Programming II",
              number: "300",
              subjectCodes: ["266"],
              graded: 100,
              averageGraded: 100,
              gpa: 3.3,
            })
          : Promise.resolve(undefined),
      courseGrades: (id) =>
        id === "cs300"
          ? Promise.resolve({
              total: sampleGrades,
              offerings: [],
              instructors: new Map(),
            })
          : Promise.resolve(undefined),
      termGrades: (termCode) =>
        Promise.resolve(termCode === 1264 ? sampleGrades : noGrades),
    });

    expect(data.popularSubjects).toHaveLength(8);
    expect(data.popularSubjects[0]).toMatchObject({
      code: "100",
      abbreviation: "MATH",
      href: "/subjects/100/mathematics",
      graded: 10000,
    });
    expect(data.totalSubjects).toBe(1);
    expect(data.firstTerm?.label).toBe("Fall 1996");
    expect(data.nextTerm?.code).toBe(1272);
    expect(data.nextTerm?.label).toBe("Fall 2026");

    expect(data.specimens.map((s) => `${s.kind}:${s.name}`)).toEqual([
      "subject:Mathematics",
      "subject:Chemistry",
      "subject:Computer Sciences",
      "course:COMP SCI 300",
      "semester:Spring 2026",
    ]);
    expect(data.specimens.find((s) => s.kind === "course")?.href).toBe(
      "/courses/cs300/programming-ii",
    );
    expect(data.specimens.find((s) => s.kind === "semester")?.href).toBe(
      "/terms/spring-2026",
    );
  });
});
