import { describe, expect, it } from "vitest";
import { buildGpaMath } from "./gpa-math.ts";
import { gpaOf, type GradeCounts } from "./grades.ts";
import {
  noNonLetterGrades,
  nonLetterFromCounts,
} from "./non-letter-grades.ts";

const sampleCounts: GradeCounts = {
  A: 120,
  AB: 80,
  B: 60,
  BC: 20,
  C: 15,
  D: 3,
  F: 2,
};

describe("buildGpaMath", () => {
  it("computes each letter term, weighted sum, total, and GPA matching gpaOf", () => {
    const breakdown = buildGpaMath(sampleCounts);
    expect(breakdown.terms).toEqual([
      { grade: "A", count: 120, weight: 4, weightLabel: "4.0", product: 480 },
      { grade: "AB", count: 80, weight: 3.5, weightLabel: "3.5", product: 280 },
      { grade: "B", count: 60, weight: 3, weightLabel: "3.0", product: 180 },
      { grade: "BC", count: 20, weight: 2.5, weightLabel: "2.5", product: 50 },
      { grade: "C", count: 15, weight: 2, weightLabel: "2.0", product: 30 },
      { grade: "D", count: 3, weight: 1, weightLabel: "1.0", product: 3 },
      { grade: "F", count: 2, weight: 0, weightLabel: "0", product: 0 },
    ]);
    expect(breakdown.weightedSum).toBe(1023);
    expect(breakdown.totalGraded).toBe(300);
    expect(breakdown.gpa).toBeCloseTo(gpaOf(sampleCounts), 10);
    expect(breakdown.gpa).toBeCloseTo(3.41, 10);
    expect(breakdown.excludedNonLetter).toBe(0);
  });

  it("counts excluded non-letter grades when present", () => {
    const nonLetter = nonLetterFromCounts({
      S: 10,
      U: 1,
      CR: 2,
      N: 0,
      P: 0,
      I: 3,
      NW: 0,
      NR: 1,
      Other: 0,
    });
    const breakdown = buildGpaMath(sampleCounts, nonLetter);
    expect(breakdown.excludedNonLetter).toBe(17);
  });

  it("reports zero excluded non-letter grades when nonLetter is none", () => {
    const breakdown = buildGpaMath(sampleCounts, noNonLetterGrades);
    expect(breakdown.excludedNonLetter).toBe(0);
  });

  it("handles all-zero counts safely without NaN", () => {
    const zero: GradeCounts = { A: 0, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 };
    const breakdown = buildGpaMath(zero);
    expect(breakdown.totalGraded).toBe(0);
    expect(breakdown.weightedSum).toBe(0);
    expect(breakdown.gpa).toBe(0);
  });
});
