import { describe, expect, it } from "vitest";
import { isMet, neededGroupKind, stillNeeded } from "./checklist.ts";
import type { Requirement } from "./requirement.ts";
import { eitherKey, parseTicks, serializeTicks, toggleTick } from "./ticks.ts";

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
const standing: Requirement = {
  kind: "condition",
  condition: {
    kind: "standing",
    levels: ["graduate/professional"],
    reach: "as-named",
  },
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
      { groups: [], otherWays: [], partWays: [] },
    );
  });

  it("follows the course route the student has ticked, never the standing", () => {
    // Ticking only COMP SCI 300 on COMP SCI 540 used to say "Still needed:
    // graduate/professional standing", the way with the fewest open groups.
    const needed = stillNeeded(cs540, ticks("COMP SCI 300"));
    expect(needed.groups).toEqual([
      [course("MATH 320"), course("MATH 340")],
      [course("STAT 311"), course("STAT 324")],
    ]);
    expect(needed.otherWays).toEqual([standing]);
  });

  it("follows the Guide's first way when nothing is ticked", () => {
    const needed = stillNeeded(cs540, ticks());
    expect(needed.groups).toHaveLength(3);
    expect(needed.otherWays).toEqual([standing]);
  });

  it("follows the closest of the ways the student has ticked in", () => {
    const route = any(
      all(course("A 1"), course("A 2"), course("A 3")),
      all(course("C 1"), course("C 2")),
    );
    expect(stillNeeded(route, ticks("A 1", "C 1")).groups).toEqual([
      [course("C 2")],
    ]);
  });

  it("names every open group of an all", () => {
    const needed = stillNeeded(
      all(any(course("A 1"), course("A 2")), course("B 1")),
      ticks(),
    );
    expect(needed.groups).toEqual([
      [course("A 1"), course("A 2")],
      [course("B 1")],
    ]);
    expect(needed.otherWays).toEqual([]);
  });
});

describe("ticks", () => {
  it("round-trips and toggles", () => {
    const stored = serializeTicks(toggleTick(ticks("b"), "a"));
    expect(stored).toBe('["a","b"]');
    expect([...toggleTick(parseTicks(stored), "b")]).toEqual(["a"]);
  });

  it("counts A for 'A or B', never the other way, and unticks either", () => {
    const either = eitherKey(["b", "a"]);
    const node = { ...standing, key: either } as Requirement;
    expect(isMet(node, ticks("b"))).toBe(true);
    expect(isMet(node, ticks(either))).toBe(true);
    expect(isMet({ ...node, key: "a" } as Requirement, ticks(either))).toBe(
      false,
    );
    // "a or c" doesn't say which, so it isn't enough for "a or b".
    expect(isMet(node, ticks(eitherKey(["a", "c"])))).toBe(false);
    expect([...toggleTick(ticks("b", "z"), either)]).toEqual(["z"]);
    expect([...toggleTick(ticks("z"), either)]).toEqual(["z", either]);
  });

  it("ignores what isn't a list of strings", () => {
    expect(parseTicks(null).size).toBe(0);
    expect(parseTicks("{").size).toBe(0);
    expect(parseTicks('{"a":1}').size).toBe(0);
    expect([...parseTicks('["a",1]')]).toEqual(["a"]);
  });
});

describe("neededGroupKind", () => {
  it("names a group of one subject's courses by that subject", () => {
    expect(neededGroupKind([course("MATH 222"), course("MATH 276")])).toEqual({
      kind: "subject",
      subject: "MATH",
    });
    expect(
      neededGroupKind([course("COMP SCI 300"), course("COMP SCI 367")]),
    ).toEqual({ kind: "subject", subject: "COMP SCI" });
  });

  it("names a group of several subjects' courses as courses", () => {
    expect(neededGroupKind([course("STAT 240"), course("MATH 309")])).toEqual({
      kind: "courses",
    });
  });

  it("names a group with a condition as a mix", () => {
    expect(neededGroupKind([course("MATH 222"), standing])).toEqual({
      kind: "mixed",
    });
  });

  it("names a single option as that one course or condition", () => {
    expect(neededGroupKind([course("COMP SCI 300")])).toEqual({
      kind: "only-course",
    });
    expect(neededGroupKind([standing])).toEqual({ kind: "only-other" });
  });
});

describe("stillNeeded with groups inside groups", () => {
  it("follows the way with the fewest groups open, counting a choice by its easiest way", () => {
    const first = all(course("A 1"), course("A 2"), course("A 3"));
    const second = all(
      course("B 1"),
      any(all(course("C 1"), course("C 2"), course("C 3")), course("D 1")),
    );
    expect(
      stillNeeded(any(first, second), ticks("A 1", "B 1")).otherWays[0],
    ).toBe(first);
  });

  it("keeps the other ways of a choice inside the way followed", () => {
    const inner = any(all(course("A 1"), course("A 2")), standing);
    const way = all(course("M 1"), inner);
    // Standing replaces A 1 and A 2, but M 1 is still needed with it.
    expect(stillNeeded(way, ticks())).toMatchObject({
      otherWays: [],
      partWays: [standing],
    });
    expect(stillNeeded(way, ticks("M 1"))).toMatchObject({
      otherWays: [standing],
      partWays: [],
    });
    expect(stillNeeded(any(way, course("Z 1")), ticks())).toMatchObject({
      otherWays: [course("Z 1")],
      partWays: [standing],
    });
  });

  it("sees a check two groups deep", () => {
    const deep = any(
      all(course("A 1"), course("A 2")),
      all(course("B 1"), any(course("C 1"), course("C 2"))),
    );
    expect(stillNeeded(deep, ticks("C 1")).groups).toEqual([[course("B 1")]]);
  });
});

it("keeps 30 checks through storage", () => {
  const many = ticks(...Array.from({ length: 30 }, (_, i) => `c:${String(i)}`));
  expect(parseTicks(serializeTicks(many))).toEqual(many);
});
