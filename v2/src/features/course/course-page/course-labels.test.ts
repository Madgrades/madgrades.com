import { describe, expect, it } from "vitest";
import type { Subject } from "../../../domain/course/course.ts";
import { headingListings } from "./course-labels.ts";

const subject = (code: string, abbreviation: string): [string, Subject] => [
  code,
  {
    code,
    abbreviation,
    name: abbreviation,
    graded: 0,
    averageGraded: 0,
    gpa: undefined,
  },
];
const subjects = new Map([
  subject("266", "COMP SCI"),
  subject("320", "E C E"),
  subject("600", "MATH"),
  subject("610", "STAT"),
  subject("700", "L I S"),
]);
const course = { number: "252", subjectCodes: ["266", "320", "600"] };

describe("headingListings", () => {
  it("puts the latest term's main listing first, then up to two others", () => {
    expect(headingListings(course, ["320", "266"], subjects)).toEqual({
      main: "E C E 252",
      also: ["COMP SCI 252"],
      more: [],
    });
    expect(
      headingListings(course, ["600", "266", "320", "610", "700"], subjects),
    ).toEqual({
      main: "MATH 252",
      also: ["COMP SCI 252", "E C E 252"],
      more: ["STAT 252", "L I S 252"],
    });
  });

  it("falls back to every subject without latest listings", () => {
    expect(headingListings(course, [], subjects).main).toBe("COMP SCI 252");
  });
});
