import { describe, expect, it } from "vitest";
import type { Requirement } from "./requirement.ts";
import {
  requisiteSummary,
  shortListings,
  summaryListings,
} from "./requisite-summary.ts";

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
const one = (listing: string) => ({
  kind: "course" as const,
  listing,
});

describe("requisiteSummary", () => {
  it("reads COMP SCI 540 as its course route, then the standing", () => {
    const tree = any(
      all(
        any(course("COMP SCI 300"), course("COMP SCI 320")),
        any(course("MATH 320"), course("MATH 340")),
      ),
      standing,
    );
    expect(requisiteSummary(tree)).toEqual({
      first: [
        {
          kind: "one-of",
          options: [one("COMP SCI 300"), one("COMP SCI 320")],
          more: 0,
          subject: "COMP SCI",
        },
        {
          kind: "one-of",
          options: [one("MATH 320"), one("MATH 340")],
          more: 0,
          subject: "MATH",
        },
      ],
      otherWays: [
        [
          {
            kind: "one",
            option: {
              kind: "condition",
              condition: {
                kind: "standing",
                levels: ["graduate/professional"],
              },
            },
          },
        ],
      ],
    });
  });

  it("names a single course on its own", () => {
    expect(requisiteSummary(course("PSYCH 202"))).toEqual({
      first: [{ kind: "one", option: one("PSYCH 202") }],
      otherWays: [],
    });
  });

  it("cuts a long list of options to three and counts the rest", () => {
    const options = ["A 1", "A 2", "A 3", "A 4", "A 5", "A 6"].map(course);
    const summary = requisiteSummary(any(...options));
    expect(summary.first).toEqual([
      {
        kind: "one-of",
        options: ["A 1", "A 2", "A 3"].map(one),
        more: 3,
        subject: "A",
      },
    ]);
  });

  it("has no subject for options in several subjects", () => {
    const [clause] = requisiteSummary(
      any(course("MATH 340"), course("M E 532")),
    ).first;
    expect(clause).toMatchObject({ kind: "one-of", subject: undefined });
  });

  it("keeps a list one over the limit whole", () => {
    const options = ["A 1", "A 2", "A 3", "A 4"].map(course);
    const [clause] = requisiteSummary(any(...options)).first;
    expect(clause).toMatchObject({ kind: "one-of", more: 0 });
  });

  it("counts a nested choice of sets it can't spell out", () => {
    const tree = all(
      course("MATH 221"),
      any(all(course("A 1"), course("A 2")), course("B 1")),
    );
    expect(requisiteSummary(tree).first).toEqual([
      { kind: "one", option: one("MATH 221") },
      { kind: "ways", count: 2 },
    ]);
  });

  it("lists each named course once", () => {
    const tree = any(
      all(course("MATH 221"), any(course("MATH 222"), course("MATH 221"))),
      standing,
    );
    expect(summaryListings(requisiteSummary(tree))).toEqual([
      "MATH 221",
      "MATH 222",
    ]);
  });
});

describe("shortListings", () => {
  it("drops a subject the listing before already named", () => {
    expect(
      shortListings(["COMP SCI 300", "COMP SCI 320", "MATH 340", "MATH 341"]),
    ).toEqual(["COMP SCI 300", "320", "MATH 340", "341"]);
  });
});
