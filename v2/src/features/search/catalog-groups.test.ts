import { describe, expect, it } from "vitest";
import { noGrades } from "../../domain/grades/grades.ts";
import type { CourseCardView } from "../../domain/listing/list-views.ts";
import { courseMatchesLevel } from "./catalog-groups.ts";

function course(code: string, title: string, codes: string[]): CourseCardView {
  return {
    id: code,
    code,
    title,
    codes,
    cues: {
      grades: noGrades,
      lastTerm: undefined,
      recentTerms: [],
      gradedPerYear: 0,
    },
  };
}

describe("courseMatchesLevel", () => {
  it("matches courses in the 100s through 600s and groups 700+ under 700", () => {
    const c1 = course("a", "Intro", ["COMP SCI 300"]);
    const c2 = course("b", "Grad", ["COMP SCI 839"]);
    const c3 = course("c", "Cross", ["MATH 240", "COMP SCI 240"]);

    expect(courseMatchesLevel(c1, 300)).toBe(true);
    expect(courseMatchesLevel(c1, 200)).toBe(false);
    expect(courseMatchesLevel(c2, 700)).toBe(true);
    expect(courseMatchesLevel(c2, 600)).toBe(false);
    expect(courseMatchesLevel(c3, 200)).toBe(true);
  });
});
