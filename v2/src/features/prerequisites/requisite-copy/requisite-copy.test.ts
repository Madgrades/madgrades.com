import { describe, expect, it } from "vitest";
import type { Requirement } from "../../../domain/prerequisites/requirement.ts";
import { groupLabel, requiredForSentence } from "./requisite-copy.ts";

const course = (listing: string): Requirement => ({
  kind: "course",
  listing,
  key: listing,
  timing: "before",
  minGrade: undefined,
});
const any = (...parts: Requirement[]): Requirement => ({
  kind: "any",
  parts,
});
const all = (...parts: Requirement[]): Requirement => ({
  kind: "all",
  parts,
});
describe("groupLabel", () => {
  it("says which courses go in the same semester ", () => {
    expect(
      groupLabel(
        all(course("A 1"), {
          kind: "course",
          listing: "A 2",
          key: "with:A 2",
          timing: "with",
          minGrade: undefined,
        }),
      ),
    ).toBe("All of: A 1 and 2 at the same time");
  });

  it("names a group by its parts, and a long one by its first few", () => {
    expect(groupLabel(all(course("STAT 240"), course("STAT 340")))).toBe(
      "All of: STAT 240 and 340",
    );
    expect(
      groupLabel(
        any(
          course("A 1"),
          course("A 2"),
          course("A 3"),
          course("A 4"),
          course("A 5"),
        ),
      ),
    ).toBe("One of: A 1, 2, 3, or 2 others");
    const five = ["1", "2", "3", "4", "5"].map((n) => course(`A ${n}`));
    expect(groupLabel(all(...five))).toBe("All 5 of these");
    expect(
      groupLabel(any(all(course("A 1"), course("A 2")), course("B 1"))),
    ).toBe("One of 2 options");
  });
});

describe("requiredForSentence", () => {
  it("says what we found, which can't be more than there is", () => {
    expect(requiredForSentence("MATH 221", 48, 9)).toBe(
      "We found 48 courses in 9 subjects that list MATH 221 as a requisite. Some requisites couldn't be read and may name it too.",
    );
    expect(requiredForSentence("MATH 221", 1, 1)).toBe(
      "We found 1 course in 1 subject that lists MATH 221 as a requisite. Some requisites couldn't be read and may name it too.",
    );
    expect(requiredForSentence("COMP SCI 540", 0, 0)).toBe(
      "We found no course that lists COMP SCI 540 as a requisite. Some requisites couldn't be read and may name it too.",
    );
  });
});
