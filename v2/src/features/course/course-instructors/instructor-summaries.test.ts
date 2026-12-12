import { describe, expect, it } from "vitest";
import type { CourseGrades } from "../../../domain/course/course.ts";
import type { InstructorOption } from "../../../domain/course/course-view.ts";
import { gradesFromCounts, noGrades } from "../../../domain/grades/grades.ts";
import { buildInstructorSummaries } from "./instructor-summaries.ts";

const highA = gradesFromCounts({
  A: 80,
  AB: 10,
  B: 10,
  BC: 0,
  C: 0,
  D: 0,
  F: 0,
});
const spread = gradesFromCounts({
  A: 20,
  AB: 20,
  B: 30,
  BC: 15,
  C: 10,
  D: 3,
  F: 2,
});
const fallOnly = gradesFromCounts({
  A: 10,
  AB: 5,
  B: 5,
  BC: 0,
  C: 0,
  D: 0,
  F: 0,
});

const options: readonly InstructorOption[] = [
  {
    id: "001",
    name: "Recent Instructor",
    gpa: 2.9,
    years: { first: 2024, last: 2026 },
  },
  {
    id: "002",
    name: "Older Instructor",
    gpa: 3.9,
    years: { first: 2018, last: 2023 },
  },
];

const courseGrades: CourseGrades = {
  total: highA,
  offerings: [
    {
      termCode: 1262,
      grades: spread,
      sections: [
        { section: "001", instructorIds: ["001"], grades: spread },
        { section: "002", instructorIds: ["001"], grades: fallOnly },
      ],
    },
    {
      termCode: 1252,
      grades: fallOnly,
      sections: [
        { section: "001", instructorIds: ["001"], grades: fallOnly },
        { section: "002", instructorIds: ["002"], grades: highA },
      ],
    },
  ],
  instructors: new Map([
    ["001", spread],
    ["002", highA],
  ]),
};

describe("buildInstructorSummaries", () => {
  it("preserves instructor order (never sorting by GPA) and attaches cumulative grades and distinct term counts", () => {
    const result = buildInstructorSummaries(options, courseGrades, undefined);
    expect(result.map((i) => i.id)).toEqual(["001", "002"]);
    expect(result[0]?.termCount).toBe(2);
    expect(result[0]?.grades).toEqual(spread);
    expect(result[1]?.termCount).toBe(1);
    expect(result[1]?.grades).toEqual(highA);
  });

  it("uses the selected term's summed section grades, years and term count", () => {
    const result = buildInstructorSummaries(options, courseGrades, 1262);
    // Only who taught the picked semester, counted over that semester.
    expect(result.map((i) => i.id)).toEqual(["001"]);
    expect(result[0]?.termCount).toBe(1);
    expect(result[0]?.years).toEqual({ first: 2025, last: 2025 });
    expect(result[0]?.grades).toEqual(
      gradesFromCounts({ A: 30, AB: 25, B: 35, BC: 15, C: 10, D: 3, F: 2 }),
    );
  });

  it("lets a picked semester outside the timeframe override it", () => {
    const result = buildInstructorSummaries(options, courseGrades, 1252, {
      minCode: 1262,
      maxCode: 1266,
    });
    expect(result.map((i) => i.id)).toEqual(["001", "002"]);
    expect(result[1]?.termCount).toBe(1);
    expect(result[1]?.years).toEqual({ first: 2024, last: 2024 });
    expect(result[1]?.grades).toEqual(highA);
  });

  it("counts years and terms inside the timeframe only", () => {
    const result = buildInstructorSummaries(options, courseGrades, undefined, {
      minCode: 1262,
      maxCode: 1262,
    });
    expect(result.map((i) => i.id)).toEqual(["001"]);
    expect(result[0]?.termCount).toBe(1);
    expect(result[0]?.years).toEqual({ first: 2025, last: 2025 });
  });

  it("spans the timeframe's years, summer included", () => {
    const withSummer: CourseGrades = {
      ...courseGrades,
      offerings: [
        ...courseGrades.offerings,
        {
          termCode: 1266,
          grades: fallOnly,
          sections: [
            { section: "001", instructorIds: ["001"], grades: fallOnly },
          ],
        },
      ],
    };
    const result = buildInstructorSummaries(options, withSummer, undefined, {
      minCode: 1252,
      maxCode: 1266,
    });
    expect(result[0]?.termCount).toBe(3);
    expect(result[0]?.years).toEqual({ first: 2024, last: 2026 });
  });

  it("returns noGrades when an instructor's sections in the selected term have no A to F grades", () => {
    const withUngradedTerm: CourseGrades = {
      ...courseGrades,
      offerings: [
        ...courseGrades.offerings,
        {
          termCode: 1264,
          grades: noGrades,
          sections: [
            { section: "001", instructorIds: ["002"], grades: noGrades },
          ],
        },
      ],
    };
    const result = buildInstructorSummaries(options, withUngradedTerm, 1264);
    expect(result.map((i) => i.id)).toEqual(["002"]);
    expect(result[0]?.grades).toEqual(noGrades);
  });

  it("handles missing courseGrades gracefully without empty distributions", () => {
    const result = buildInstructorSummaries(options, undefined, undefined);
    expect(result[0]?.termCount).toBeUndefined();
    expect(result[0]?.grades).toEqual(noGrades);
  });
});
