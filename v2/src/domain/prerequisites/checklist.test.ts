import { describe, expect, it } from "vitest";
import { isMet, stillNeeded } from "./checklist.ts";
import type { Requirement } from "./requirement.ts";
import { parseTicks, serializeTicks, toggleTick } from "./ticks.ts";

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
const standing: Requirement = {
  kind: "condition",
  condition: { kind: "standing", levels: ["graduate/professional"] },
  key: "standing:graduate-professional",
};

// COMP SCI 540: (300 or 320) and (MATH 320 or 340) and (STAT 311 or 324),
// or graduate/professional standing.
const cs540 = any(
  all(
    any(course("COMP SCI 300"), course("COMP SCI 320")),
    any(course("MATH 320"), course("MATH 340")),
    any(course("STAT 311"), course("STAT 324")),
  ),
  standing,
);
const ticks = (...keys: string[]) => new Set(keys);

describe("isMet", () => {
  const cases: [string, Requirement, ReadonlySet<string>, boolean][] = [
    ["a course when ticked", course("A 1"), ticks("A 1"), true],
    ["a course when not ticked", course("A 1"), ticks(), false],
    [
      "any with one part",
      any(course("A 1"), course("A 2")),
      ticks("A 2"),
      true,
    ],
    [
      "all with one part missing",
      all(course("A 1"), course("A 2")),
      ticks("A 1"),
      false,
    ],
    ["a condition only when ticked", standing, ticks("A 1"), false],
    [
      "540 by standing alone",
      cs540,
      ticks("standing:graduate-professional"),
      true,
    ],
    [
      "540 with two of three groups",
      cs540,
      ticks("COMP SCI 300", "MATH 340"),
      false,
    ],
    [
      "540 with all three groups",
      cs540,
      ticks("COMP SCI 300", "MATH 340", "STAT 324"),
      true,
    ],
  ];
  it.each(cases)("%s", (_, node, given, expected) => {
    expect(isMet(node, given)).toBe(expected);
  });
});

describe("stillNeeded", () => {
  it("is empty once met", () => {
    expect(stillNeeded(cs540, ticks("standing:graduate-professional"))).toEqual(
      [],
    );
  });

  it("lists the open group of the closest way, the Guide's first on a tie", () => {
    const needed = stillNeeded(cs540, ticks("COMP SCI 300", "MATH 340"));
    expect(needed).toEqual([[course("STAT 311"), course("STAT 324")]]);
  });

  it("follows the course route when it is as close as another", () => {
    const route = any(
      all(course("A 1"), any(course("B 1"), course("B 2"))),
      all(course("C 1"), course("C 2")),
    );
    expect(stillNeeded(route, ticks("A 1"))).toEqual([
      [course("B 1"), course("B 2")],
    ]);
  });

  it("names every open group of an all", () => {
    const needed = stillNeeded(
      all(any(course("A 1"), course("A 2")), course("B 1")),
      ticks(),
    );
    expect(needed).toEqual([[course("A 1"), course("A 2")], [course("B 1")]]);
  });
});

describe("ticks", () => {
  it("round-trips and toggles", () => {
    const stored = serializeTicks(toggleTick(ticks("b"), "a"));
    expect(stored).toBe('["a","b"]');
    expect([...toggleTick(parseTicks(stored), "b")]).toEqual(["a"]);
  });

  it("ignores what isn't a list of strings", () => {
    expect(parseTicks(null).size).toBe(0);
    expect(parseTicks("{").size).toBe(0);
    expect(parseTicks('{"a":1}').size).toBe(0);
    expect([...parseTicks('["a",1]')]).toEqual(["a"]);
  });
});
