import { describe, expect, it } from "vitest";
import {
  laterRequirement,
  laterStatus,
  type WithoutCourse,
} from "./later-requirement.ts";
import {
  withTickKey,
  type CourseTiming,
  type Requirement,
} from "./requirement.ts";

const course = (
  listing: string,
  timing: CourseTiming = "before",
): Requirement => ({
  kind: "course",
  listing,
  key: timing === "with" ? withTickKey(listing) : listing,
  timing,
  minGrade: undefined,
});
const any = (...parts: Requirement[]): Requirement => ({ kind: "any", parts });
const all = (...parts: Requirement[]): Requirement => ({ kind: "all", parts });
const senior: Requirement = {
  kind: "condition",
  condition: { kind: "standing", levels: ["senior"], reach: "or-higher" },
  key: "standing:senior",
};
const own = course("CHEM 343");

const read = (tree: Requirement) => {
  const requirement = laterRequirement(tree, "words", "CHEM 343");
  if (requirement.kind === "words") {
    throw new Error("expected an understood requirement");
  }
  return requirement;
};
const status = (tree: Requirement, ...ticks: string[]) =>
  laterStatus(read(tree), "CHEM 343", new Set(ticks));

describe("laterRequirement", () => {
  it.each<[string, Requirement, WithoutCourse, "may" | "only" | undefined]>([
    ["the only course", own, "never", undefined],
    ["one of two", any(own, course("CHEM 341")), "option", undefined],
    [
      "one way of two, with a course both share",
      all(any(own, course("CHEM 341")), course("A 1")),
      "option",
      undefined,
    ],
    ["or senior standing", any(own, senior), "status", undefined],
    // FINANCE 410's shape.
    [
      "one of several courses, or senior standing",
      any(all(own, course("A 1")), senior),
      "status",
      undefined,
    ],
    [
      "one of two, with senior standing",
      all(any(own, course("CHEM 341")), senior),
      "option",
      undefined,
    ],
    ["required with others", all(own, course("A 1")), "never", undefined],
    ["allowed together", course("CHEM 343", "before-or-with"), "never", "may"],
    ["only together", course("CHEM 343", "with"), "never", "only"],
  ])("reads the page's course as %s", (_, tree, without, sameTime) => {
    expect(read(tree)).toMatchObject({ without, sameTime });
  });

  it.each<[string, Requirement | undefined]>([
    ["unread", undefined],
    ["without the page's course", course("A 1")],
    ["with a grade", { ...own, minGrade: "C" } as Requirement],
  ])("keeps the Guide's words for a requirement %s", (_, tree) => {
    expect(laterRequirement(tree, "words", "CHEM 343")).toEqual({
      kind: "words",
      text: "words",
    });
  });
});

describe("laterStatus", () => {
  // CHEM 345's shape: CHEM 343, CHEM 344 and one of three MATH courses.
  const chem345 = all(
    own,
    course("CHEM 344"),
    any(course("MATH 211"), course("MATH 221"), course("MATH 217")),
  );

  it("never says met before anything is checked", () => {
    expect(status(own)).toEqual({
      kind: "open",
      groups: [],
      otherWays: { kind: "none" },
    });
    expect(status(own, "Z 9").kind).toBe("met");
  });

  it("moves from open to partial to met as checks help", () => {
    expect(status(chem345, "PHYSICS 201").kind).toBe("open");
    expect(status(chem345, "MATH 221")).toMatchObject({
      kind: "partial",
      groups: [[course("CHEM 344")]],
    });
    expect(status(chem345, "MATH 221", "CHEM 344").kind).toBe("met");
  });

  it("counts a course to take in the same semester only when planned", () => {
    const both = all(own, course("CHEM 344", "with"));
    expect(status(both, "CHEM 344").kind).toBe("open");
    expect(status(both, withTickKey("CHEM 344")).kind).toBe("met");
    expect(status(course("CHEM 343", "with"), "Z 9").kind).toBe("met");
  });

  it("marks other ways only when they go through courses", () => {
    const together = all(own, course("A 1"));
    expect(status(any(together, senior))).toMatchObject({
      otherWays: { kind: "none" },
    });
    expect(status(any(together, course("B 1")))).toMatchObject({
      otherWays: { kind: "named", ways: [course("B 1")] },
    });
    expect(
      status(any(together, course("B 1"), course("B 2"), course("B 3"))),
    ).toMatchObject({ otherWays: { kind: "unnamed" } });
    // B 1 alone isn't enough here, so it isn't named as if it were.
    expect(
      status(all(any(together, course("B 1")), course("C 1"))),
    ).toMatchObject({ otherWays: { kind: "unnamed" } });
  });
});
