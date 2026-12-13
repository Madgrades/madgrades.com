import { describe, expect, it } from "vitest";
import type { Grades } from "../../domain/grades/grades.ts";
import {
  courseCode,
  isHighConfidenceMatch,
  moveActive,
} from "./suggestions.ts";

type CourseSuggestion = Parameters<typeof isHighConfidenceMatch>[1][number];

describe("courseCode", () => {
  it("names each subject with the number", () => {
    expect(
      courseCode(
        { subjectCodes: ["266"], number: "577" },
        { "266": "COMP SCI" },
      ),
    ).toBe("COMP SCI 577");
    expect(
      courseCode(
        { subjectCodes: ["1", "2"], number: "101" },
        { "1": "BIOLOGY", "2": "ZOOLOGY" },
      ),
    ).toBe("BIOLOGY 101, ZOOLOGY 101");
  });
});

describe("moveActive", () => {
  it("wraps through the input", () => {
    expect(moveActive(-1, 3, "ArrowDown")).toBe(0);
    expect(moveActive(2, 3, "ArrowDown")).toBe(-1);
    expect(moveActive(-1, 3, "ArrowUp")).toBe(2);
    expect(moveActive(0, 0, "ArrowDown")).toBe(-1);
  });
});

describe("isHighConfidenceMatch", () => {
  const sampleGrades: Grades = {
    kind: "graded",
    counts: { A: 10, AB: 5, B: 3, BC: 1, C: 1, D: 0, F: 0 },
  };
  const course = (
    id: string,
    number: string,
    codes: readonly string[],
    title: string,
    exactMatch = false,
  ): CourseSuggestion => ({
    id,
    code: id,
    number,
    subjectCodes: [],
    codes,
    title,
    grades: sampleGrades,
    exactMatch,
  });

  it("trusts the one course the API says a subject and number name", () => {
    const bio130 = course(
      "c1",
      "130",
      ["BIOLOGY 130", "BOTANY 130"],
      "General Botany",
      true,
    );
    const compBio = course("c2", "501", ["COMP BIO 501"], "Histology");
    expect(
      isHighConfidenceMatch("bio 130", [bio130, compBio], [], [], {}),
    ).toBe(true);
  });

  it("stays false when a subject and number name more than one course", () => {
    const biocore = course("c1", "301", ["BIOCORE 301"], "Evolution", true);
    const biochem = course("c2", "301", ["BIOCHEM 301"], "Biochemistry", true);
    expect(
      isHighConfidenceMatch("bio 301", [biocore, biochem], [], [], {}),
    ).toBe(false);
  });

  it("matches unambiguous multi-word subject initials like cs302 and cs657", () => {
    const cs302 = course(
      "c1",
      "302",
      ["COMP SCI 302"],
      "Introduction to Programming",
    );
    const econ302 = course(
      "c2",
      "302",
      ["ECON 302"],
      "Intermediate Macroeconomics",
    );
    expect(isHighConfidenceMatch("cs302", [cs302, econ302], [], [], {})).toBe(
      true,
    );
    expect(isHighConfidenceMatch("cs 302", [cs302, econ302], [], [], {})).toBe(
      true,
    );

    const cs657 = course("c3", "657", ["CNSR SCI 657"], "Consumer Behavior");
    const econ657 = course("c4", "657", ["ECON 657"], "Topics");
    expect(isHighConfidenceMatch("cs657", [cs657, econ657], [], [], {})).toBe(
      true,
    );
  });

  it("stays false when two returned courses share the same initials and number", () => {
    const compSci340 = course("c1", "340", ["COMP SCI 340"], "Course A");
    const cnsrSci340 = course("c2", "340", ["CNSR SCI 340"], "Course B");
    expect(
      isHighConfidenceMatch("cs340", [compSci340, cnsrSci340], [], [], {}),
    ).toBe(false);
  });
});
