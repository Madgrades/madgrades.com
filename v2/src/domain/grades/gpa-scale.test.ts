import { describe, expect, it } from "vitest";
import { gpaScalePlace } from "./gpa-scale.ts";

describe("gpaScalePlace", () => {
  it.each([
    [4, "A"],
    [3.9, "A"],
    [3.6, "AB"],
    [3.5, "AB"],
    [3.4, "AB"],
    [3.1, "B"],
    [3, "B"],
    [2.9, "B"],
    [2.5, "BC"],
    [2, "C"],
    [1, "D"],
    [0.1, "F"],
    [0, "F"],
    // Shown as 3.40, so it reads as about AB.
    [3.399, "AB"],
  ] as const)("%d is about %s", (gpa, grade) => {
    expect(gpaScalePlace(gpa)).toEqual({ kind: "near", grade });
  });

  it.each([
    [3.21, "B", "AB"],
    [3.39, "B", "AB"],
    [3.61, "AB", "A"],
    [3.89, "AB", "A"],
    [2.89, "BC", "B"],
    [2.61, "BC", "B"],
    [2.39, "C", "BC"],
    [1.5, "D", "C"],
    [0.5, "F", "D"],
    [0.11, "F", "D"],
  ] as const)("%d is between %s and %s", (gpa, lower, upper) => {
    expect(gpaScalePlace(gpa)).toEqual({ kind: "between", lower, upper });
  });

  it("keeps a GPA outside 0 to 4 on the scale", () => {
    expect(gpaScalePlace(4.2)).toEqual({ kind: "near", grade: "A" });
    expect(gpaScalePlace(-1)).toEqual({ kind: "near", grade: "F" });
  });
});
