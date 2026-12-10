import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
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
  it("loads top 8 popular subjects, subject count, and first term", async () => {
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
                name: "Subject 0",
                abbreviation: "SUBJ A",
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
    });

    expect(data.popularSubjects).toHaveLength(8);
    expect(data.popularSubjects[0]).toMatchObject({
      code: "100",
      abbreviation: "SUBJ A",
      href: "/subjects/100/subject-0",
      graded: 10000,
    });
    expect(data.totalSubjects).toBe(1);
    expect(data.firstTerm?.label).toBe("Fall 1996");
    expect(data.nextTerm?.code).toBe(1272);
    expect(data.nextTerm?.label).toBe("Fall 2026");
  });
});
