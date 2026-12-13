import { describe, expect, it } from "vitest";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import { laterStatus, needsWords, type NeedsWords } from "./later-status.ts";

const course = (listing: string): Requirement => ({
  kind: "course",
  listing,
  key: listing,
  sameTimeOk: false,
  minGrade: undefined,
});
const any = (...parts: Requirement[]): Requirement => ({
  kind: "any",
  parts,
  sameTime: false,
});
const all = (...parts: Requirement[]): Requirement => ({
  kind: "all",
  parts,
  sameTime: false,
});
const words: NeedsWords = {
  locale: "en",
  oneOf: "one of {options}",
  others: { 1: "1 other", 2: "2 others", 3: "3 others" },
  andMore: { 1: "(and 1 more)", 2: "(and 2 more)" },
  condition: () => "senior standing",
};
const say = (
  requirement: Requirement,
  ticks: readonly string[] = [],
): { state: string; needs: string } => {
  const status = laterStatus(requirement, "CHEM 343", new Set(ticks));
  return { state: status.state, needs: needsWords(status.groups, words) };
};

// CHEM 345 (made up from its Guide shape): CHEM 343 and CHEM 344 and one
// of MATH 211, 221 or 217.
const chem345 = all(
  course("CHEM 343"),
  course("CHEM 344"),
  any(course("MATH 211"), course("MATH 221"), course("MATH 217")),
);

describe("laterStatus", () => {
  it("names what else a course needs before anything is checked", () => {
    expect(say(chem345)).toEqual({
      state: "open",
      needs: "CHEM 344 and one of MATH 211, 221, or 217",
    });
  });

  it("is partly met once one of the other groups is checked", () => {
    expect(say(chem345, ["MATH 221"])).toEqual({
      state: "partial",
      needs: "CHEM 344",
    });
  });

  it("is met when the checks cover the rest", () => {
    expect(say(chem345, ["MATH 221", "CHEM 344"])).toEqual({
      state: "met",
      needs: "",
    });
  });

  it("stays open when a check helps none of its groups", () => {
    expect(say(chem345, ["PHYSICS 201"]).state).toBe("open");
  });

  it("needs nothing else when this course is all it lists", () => {
    expect(say(course("CHEM 343"))).toEqual({ state: "open", needs: "" });
  });

  it("follows the way through this course when it is one option", () => {
    // (CHEM 343 or CHEM 341) and BIOCHEM 501.
    expect(
      say(
        all(any(course("CHEM 343"), course("CHEM 341")), course("BIOCHEM 501")),
      ),
    ).toEqual({ state: "open", needs: "BIOCHEM 501" });
  });
});

describe("needsWords", () => {
  it("names the first options of a long group and counts the rest", () => {
    const group = ["211", "217", "221", "222", "234"].map((number) =>
      course(`MATH ${number}`),
    );
    expect(needsWords([group], words)).toBe(
      "one of MATH 211, 217, 221, or 2 others",
    );
  });

  it("names single courses, then one choice, and counts the rest", () => {
    const groups = ["A 1", "B 1", "C 1", "D 1"].map((listing) => [
      course(listing),
    ]);
    expect(needsWords(groups, words)).toBe("A 1, B 1, and C 1 (and 1 more)");
    expect(needsWords(groups.slice(0, 3), words)).toBe("A 1, B 1, and C 1");
    // CHEM 524: one of CHEM 116, 327 or 329; MATH 222; one of PHYSICS
    // 202, 208 or 248.
    const chem = [course("CHEM 116"), course("CHEM 327"), course("CHEM 329")];
    const physics = [
      course("PHYSICS 202"),
      course("PHYSICS 208"),
      course("PHYSICS 248"),
    ];
    expect(needsWords([chem, [course("MATH 222")], physics], words)).toBe(
      "MATH 222 and one of CHEM 116, 327, or 329 (and 1 more)",
    );
  });
});
