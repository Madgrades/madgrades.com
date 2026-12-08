import { describe, expect, it } from "vitest";
import {
  gpaOf,
  gradedTotal,
  gradesFromCounts,
  noGrades,
  sharesOf,
  sumGrades,
  type GradeCounts,
} from "./grades.ts";

// COMP SCI 577's totals from the v2 API, whose GPA it reports as 3.0943.
const cs577: GradeCounts = {
  A: 3409,
  AB: 1683,
  B: 2825,
  BC: 1423,
  C: 1129,
  D: 437,
  F: 164,
};

describe("grades", () => {
  it("matches the API's total and GPA", () => {
    expect(gradedTotal(cs577)).toBe(11070);
    expect(gpaOf(cs577)).toBeCloseTo(3.094308943089431, 10);
  });

  it("shares add up to one, in chart order", () => {
    const shares = sharesOf(cs577);
    expect(shares.map((s) => s.grade)).toEqual([
      "A",
      "AB",
      "B",
      "BC",
      "C",
      "D",
      "F",
    ]);
    expect(shares.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1, 12);
  });

  it("treats all zeros as no grades, never a 0.0 GPA", () => {
    const zeros = { A: 0, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 };
    expect(gradesFromCounts(zeros)).toEqual(noGrades);
  });

  it("sums graded parts and ignores parts without grades", () => {
    const one = gradesFromCounts({ ...cs577 });
    const total = sumGrades([one, noGrades, one]);
    expect(total.kind).toBe("graded");
    if (total.kind === "graded") {
      expect(gradedTotal(total.counts)).toBe(22140);
      expect(gpaOf(total.counts)).toBeCloseTo(gpaOf(cs577), 12);
    }
    expect(sumGrades([noGrades])).toEqual(noGrades);
  });
});
