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
      main: { label: "E C E 252", subject: "320" },
      also: [{ label: "COMP SCI 252", subject: "266" }],
      more: [],
    });
    expect(
      headingListings(course, ["600", "266", "320", "610", "700"], subjects),
    ).toEqual({
      main: { label: "MATH 252", subject: "600" },
      also: [
        { label: "COMP SCI 252", subject: "266" },
        { label: "E C E 252", subject: "320" },
      ],
      more: [
        { label: "STAT 252", subject: "610" },
        { label: "L I S 252", subject: "700" },
      ],
    });
  });

  it("falls back to every subject without latest listings", () => {
    expect(headingListings(course, [], subjects).main).toEqual({
      label: "COMP SCI 252",
      subject: "266",
    });
  });
});
