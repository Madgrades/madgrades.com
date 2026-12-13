import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { sparkShape } from "./grade-spark-shape.ts";

const grades = gradesFromCounts({
  A: 50,
  AB: 25,
  B: 0,
  BC: 10,
  C: 5,
  D: 1,
  F: 0,
});

describe("sparkShape", () => {
  it("draws 60 by 28 by default", () => {
    const shape = sparkShape(grades);
    expect(shape?.width).toBe(60);
    expect(shape?.height).toBe(28);
    expect(shape?.bars[0]).toMatchObject({ grade: "A", y: 1, h: 26 });
  });

  it("draws at the size given, as the search box does", () => {
    const shape = sparkShape(grades, { width: 56, height: 22 });
    expect(shape?.bars.map((b) => [b.x, b.y, b.h])).toEqual([
      [1, 1, 20],
      [9, 11, 10],
      [17, 21, 0],
      [25, 17, 4],
      [33, 19, 2],
      [41, 20, 1],
      [49, 21, 0],
    ]);
  });

  it("draws nothing with no grades", () => {
    expect(sparkShape({ kind: "none" })).toBeUndefined();
  });
});
