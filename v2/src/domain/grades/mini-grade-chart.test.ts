import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "./grades.ts";
import { miniGradeChart } from "./mini-grade-chart.ts";

const counts = (a: number) => ({ A: a, AB: 3, B: 2, BC: 0, C: 1, D: 0, F: 0 });

describe("miniGradeChart", () => {
  it("highlights the most common grade", () => {
    const chart = miniGradeChart(gradesFromCounts(counts(100)));
    expect(chart?.few).toBe(false);
    expect(
      chart?.bars.filter((bar) => bar.top).map((bar) => bar.grade),
    ).toEqual(["A"]);
  });

  it("highlights no grade when it rests on few grades", () => {
    // 21 grades, as ITALIAN 202: the peak is too uncertain to point at.
    const chart = miniGradeChart(gradesFromCounts(counts(15)));
    expect(chart?.total).toBe(21);
    expect(chart?.few).toBe(true);
    expect(chart?.top).toBe("A");
    expect(chart?.bars.some((bar) => bar.top)).toBe(false);
  });

  it("draws nothing without grades", () => {
    expect(miniGradeChart(noGrades)).toBeUndefined();
  });
});
