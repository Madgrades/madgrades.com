import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import { termFromCode } from "../../domain/terms/term.ts";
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

const api: Parameters<typeof loadSubjectsDirectory>[0] = {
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
                courseCount: 31,
                lastTerm: termFromCode(1262),
              },
            ]
          : [],
      pages: 1,
      subjects: [],
      instructors: [],
      firstTerm: undefined,
    }),
};

describe("loadSubjectsDirectory", () => {
  it("merges subject metadata with grade distributions and groups A to Z", async () => {
    const directory = await loadSubjectsDirectory(api, "name", "en");

    expect(directory.total).toBe(2);
    expect(directory.groups.map((g) => g.letter)).toEqual(["C", "M"]);
    expect(directory.groups[0]?.items[0]?.grades).toEqual(sampleGrades);
    expect(directory.groups[1]?.items[0]?.grades).toEqual(noGrades);
    expect(directory.groups[0]?.items[0]?.courseCount).toBe(31);
    expect(directory.groups[0]?.items[0]?.lastTerm?.code).toBe(1262);
    expect(directory.groups[1]?.items[0]?.courseCount).toBe(0);
    expect(directory.sorted).toEqual([]);
  });

  it("lists every subject in one list for another sort", async () => {
    const directory = await loadSubjectsDirectory(api, "students", "en");
    expect(directory.sorted.map((s) => s.code)).toEqual(["600", "266"]);
    const byCourses = await loadSubjectsDirectory(api, "courses", "en");
    expect(byCourses.sorted.map((s) => s.code)).toEqual(["266", "600"]);
  });
});
