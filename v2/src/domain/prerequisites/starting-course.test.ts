import { describe, expect, it } from "vitest";
import { isSuggested, type StartingCourse } from "./starting-course.ts";

const course = (codes: string[], laterCount: number): StartingCourse => ({
  code: "abcd",
  title: "A course",
  codes,
  grades: { kind: "none" },
  laterCount,
  laterSubjectCount: 1,
});

describe("isSuggested", () => {
  it.each([
    ["an undergraduate course leading to many", ["COMP SCI 220"], 263, true],
    ["a course leading to too few", ["MATH 96"], 2, false],
    ["a graduate course", ["MATH 709", "STAT 709"], 5, false],
    [
      "a course cross-listed at a graduate number",
      ["MATH 699", "STAT 726"],
      9,
      false,
    ],
  ])("%s", (_, codes, later, expected) => {
    expect(isSuggested(course(codes, later))).toBe(expected);
  });
});
