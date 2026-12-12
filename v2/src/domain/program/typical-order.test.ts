import { describe, expect, it } from "vitest";
import { noGrades } from "../grades/grades.ts";
import type {
  CourseLink,
  GroupRule,
  MajorCourse,
  RequirementGroup,
} from "./major.ts";
import { typicalOrder } from "./typical-order.ts";

function group(rule: GroupRule, lines: string[][]): RequirementGroup {
  return {
    number: 1,
    section: "Requirements",
    label: "",
    rule,
    lines: lines.map((options) => ({
      options: options.map((listing) => ({
        listings: listing.split(" & "),
        title: "",
      })),
    })),
    ranges: [],
  };
}

function courses(...listings: string[]): ReadonlyMap<string, MajorCourse> {
  return new Map(
    listings.map((listing) => [
      listing,
      {
        listing,
        grades: noGrades,
        course: {
          id: listing,
          code: listing,
          number: "",
          subjectCodes: [],
          title: listing,
          graded: 0,
          averageGraded: 0,
          gpa: undefined,
        },
      },
    ]),
  );
}

function link(
  courseId: string,
  earlierId: string,
  kind: CourseLink["kind"] = "required",
): CourseLink {
  return { courseId, earlierId, kind };
}

describe("typicalOrder", () => {
  it("puts courses with no prerequisites among them first", () => {
    const order = typicalOrder({
      groups: [group({ kind: "all" }, [["CS 300"], ["CS 400"], ["CS 252"]])],
      courses: courses("CS 252", "CS 300", "CS 400"),
      links: [link("CS 300", "CS 252", "one-of"), link("CS 400", "CS 300")],
    });
    expect(order).toEqual([["CS 252"], ["CS 300"], ["CS 400"]]);
  });

  it("goes one step after the latest prerequisite", () => {
    const order = typicalOrder({
      groups: [
        group({ kind: "all" }, [["MATH 221"], ["CS 300"], ["CS 400"]]),
        group({ kind: "all" }, [["MATH 222"]]),
      ],
      courses: courses("MATH 221", "MATH 222", "CS 300", "CS 400"),
      links: [
        link("MATH 222", "MATH 221"),
        link("CS 400", "CS 300"),
        link("CS 400", "MATH 222"),
      ],
    });
    expect(order).toEqual([["MATH 221", "CS 300"], ["MATH 222"], ["CS 400"]]);
  });

  it("takes the first option of a short choice and skips long ones", () => {
    const order = typicalOrder({
      groups: [
        group({ kind: "courses", count: 1 }, [["MATH 320"], ["MATH 340"]]),
        group({ kind: "courses", count: 1 }, [
          ["A"],
          ["B"],
          ["C"],
          ["D"],
          ["E"],
        ]),
        group({ kind: "all" }, [["MATH 221 & MATH 222", "MATH 171"]]),
      ],
      courses: courses("MATH 320", "MATH 340", "A", "MATH 221", "MATH 222"),
      links: [],
    });
    expect(order).toEqual([["MATH 320", "MATH 221", "MATH 222"]]);
  });

  it("lets courses taken at the same time sit together", () => {
    const order = typicalOrder({
      groups: [group({ kind: "all" }, [["PHYS 201"], ["MATH 222"]])],
      courses: courses("PHYS 201", "MATH 222"),
      links: [link("PHYS 201", "MATH 222", "concurrent")],
    });
    expect(order).toEqual([["PHYS 201", "MATH 222"]]);
  });

  it("survives a cycle in the links", () => {
    const order = typicalOrder({
      groups: [group({ kind: "all" }, [["A"], ["B"]])],
      courses: courses("A", "B"),
      links: [link("A", "B"), link("B", "A")],
    });
    expect(order.flat().sort()).toEqual(["A", "B"]);
  });

  it("is empty with fewer than two courses on Madgrades", () => {
    const order = typicalOrder({
      groups: [group({ kind: "all" }, [["CS 300"], ["NOT 101"]])],
      courses: courses("CS 300"),
      links: [],
    });
    expect(order).toEqual([]);
  });
});
