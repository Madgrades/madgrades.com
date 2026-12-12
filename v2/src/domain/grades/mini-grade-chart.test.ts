import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "./grades.ts";
import { miniGradeChart } from "./mini-grade-chart.ts";

const counts = (a: number) => ({ A: a, AB: 3, B: 2, BC: 0, C: 1, D: 0, F: 0 });

describe("miniGradeChart", () => {
  it("draws every grade's bar, with its share for the label", () => {
    const chart = miniGradeChart(gradesFromCounts(counts(100)));
    expect(chart?.few).toBe(false);
    expect(chart?.bars.map((bar) => bar.grade)).toEqual([
      "A",
      "AB",
      "B",
      "BC",
      "C",
      "D",
      "F",
    ]);
    expect(chart?.shares.map((share) => share.count)).toEqual([
      100, 3, 2, 0, 1, 0, 0,
    ]);
    // A grade never given has no bar.
    expect(chart?.bars.map((bar) => bar.bar !== undefined)).toEqual([
      true,
      true,
      true,
      false,
      true,
      false,
      false,
    ]);
  });

  it("marks a chart that rests on few grades", () => {
    // 21 grades, as ITALIAN 202.
    const chart = miniGradeChart(gradesFromCounts(counts(15)));
    expect(chart?.total).toBe(21);
    expect(chart?.few).toBe(true);
  });

  it("draws nothing without grades", () => {
    expect(miniGradeChart(noGrades)).toBeUndefined();
  });
});
