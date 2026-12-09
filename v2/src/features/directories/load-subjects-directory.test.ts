import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import { loadSubjectsDirectory } from "./load-subjects-directory.ts";

const sampleGrades = gradesFromCounts({
  A: 10,
  AB: 5,
  B: 5,
  BC: 2,
  C: 1,
  D: 0,
  F: 0,
});

describe("loadSubjectsDirectory", () => {
  it("merges subject metadata with grade distributions and groups A to Z", async () => {
    const directory = await loadSubjectsDirectory(
      {
        subjects: () =>
          Promise.resolve(
            new Map([
              [
                "600",
                {
                  code: "600",
                  name: "Mathematics",
                  abbreviation: "MATH",
                  graded: 1000,
                  averageGraded: 50,
                  gpa: 3.1,
                },
              ],
              [
                "266",
                {
                  code: "266",
                  name: "Computer Sciences",
                  abbreviation: "COMP SCI",
                  graded: 500,
                  averageGraded: 40,
                  gpa: 3.3,
                },
              ],
            ]),
          ),
        explorePage: ({ page }) =>
          Promise.resolve({
            rows:
              page === 1
                ? [
                    {
                      id: "266",
                      code: "",
                      name: "Computer Sciences",
                      codes: [],
                      graded: 500,
                      averageGraded: 40,
                      gpa: 3.3,
                      grades: sampleGrades,
                      cues: undefined,
                    },
                  ]
                : [],
            pages: 1,
            subjects: [],
            instructors: [],
            firstTerm: undefined,
          }),
      },
      "en",
    );

    expect(directory.total).toBe(2);
    expect(directory.groups.map((g) => g.letter)).toEqual(["C", "M"]);
    expect(directory.groups[0]?.items[0]?.grades).toEqual(sampleGrades);
    expect(directory.groups[1]?.items[0]?.grades).toEqual(noGrades);
  });
});
