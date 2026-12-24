import { describe, expect, it } from "vitest";
import type { LaterRequirement } from "../../domain/prerequisites/later-requirement.ts";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import type { LaterLabels } from "./checklist-props.ts";
import { laterRow, needsWords, type NeedsWords } from "./later-row.ts";

const course = (listing: string): Requirement => ({
  kind: "course",
  listing,
  key: listing,
  timing: "before",
  minGrade: undefined,
});
const any = (...parts: Requirement[]): Requirement => ({ kind: "any", parts });
const all = (...parts: Requirement[]): Requirement => ({ kind: "all", parts });
const words: NeedsWords = {
  locale: "en",
  oneOf: "one of {options}",
  others: { 1: "1 other", 2: "2 others", 3: "3 others" },
  andMore: { 1: "(and 1 more)", 2: "(and 2 more)" },
  atSameTime: "{name} at the same time",
  condition: () => "senior standing",
};
const labels: LaterLabels = {
  met: "met",
  partly: "partly",
  also: "also {needs}",
  alsoInstead: "also {needs}; instead {ways}",
  alsoOtherWays: "also {needs}; other ways",
  none: "none",
  words: "its requisites:",
  noWords: "see its page",
  excluded: "not after {courses}",
};
const own = course("CHEM 343");
const understood = (
  tree: Requirement,
  exclusions: readonly string[] = [],
): LaterRequirement => ({
  kind: "understood",
  tree,
  exclusions: exclusions.map((listing) => ({ listing, key: listing })),
  optional: false,
  sameTime: undefined,
});
const row = (requirement: LaterRequirement, ...ticks: string[]) =>
  laterRow(requirement, "CHEM 343", new Set(ticks), labels, words);

describe("laterRow", () => {
  it("quotes the Guide, or points to the page, whatever is checked", () => {
    expect(row({ kind: "words", text: "CHEM 343 or two" }, "CHEM 343")).toEqual(
      {
        state: "open",
        text: "its requisites:",
        quote: "CHEM 343 or two",
      },
    );
    expect(row({ kind: "words", text: undefined }, "CHEM 343")).toEqual({
      state: "open",
      text: "see its page",
    });
  });

  it("says what else is needed, then partly met, then met", () => {
    const both = understood(all(own, course("A 1"), course("B 1")));
    expect(row(both)).toEqual({ state: "open", text: "also A 1 and B 1" });
    expect(row(both, "A 1")).toEqual({
      state: "partial",
      text: "partly · also B 1",
    });
    expect(row(both, "A 1", "B 1")).toEqual({ state: "met", text: "met" });
    expect(row(understood(own))).toEqual({ state: "open", text: "none" });
  });

  it("puts credit for an excluded course before a met requirement", () => {
    expect(row(understood(own, ["X 1", "X 2"]), "X 1", "X 2")).toEqual({
      state: "open",
      text: "not after X 1 or X 2",
    });
    expect(row(understood(own, ["X 1"])).text).toBe("none");
  });

  it("names another way through courses, or says there are some", () => {
    const together = all(own, course("A 1"));
    expect(row(understood(any(together, course("B 1")))).text).toBe(
      "also A 1; instead B 1",
    );
    expect(
      row(understood(any(together, all(course("B 1"), course("B 2"))))).text,
    ).toBe("also A 1; other ways");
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
