import { describe, expect, it } from "vitest";
import type { Requirement } from "../../../domain/prerequisites/requirement.ts";
import { requisiteSummary } from "../../../domain/prerequisites/requisite-summary.ts";
import {
  groupLabel,
  requiredForSentence,
  summaryLines,
} from "./requisite-copy.ts";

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
const lines = (tree: Requirement) => summaryLines(requisiteSummary(tree));

describe("summaryLines", () => {
  it("keeps a short requirement to one sentence in the Guide's terms", () => {
    expect(lines(any(course("MATH 221"), course("MATH 217")))).toEqual([
      { kind: "text", text: "Requisites: one of MATH 221 or 217." },
    ]);
  });

  it("lists mixed and/or instead of one long sentence (ECON 435)", () => {
    expect(
      lines(
        all(
          any(course("ECON 301"), course("ECON 311")),
          any(course("ECON 302"), course("ECON 312")),
          course("ECON 330"),
        ),
      ),
    ).toEqual([
      {
        kind: "list",
        lead: "You need all of these:",
        items: ["one of ECON 301 or 311", "one of ECON 302 or 312", "ECON 330"],
      },
    ]);
  });

  it("spells out a short other way, such as a standing", () => {
    expect(
      lines(any(all(course("COMP SCI 300"), course("MATH 222")), standing)),
    ).toEqual([
      { kind: "text", text: "Requisites: COMP SCI 300 and MATH 222." },
      {
        kind: "text",
        text: "Or instead: graduate/\u200bprofessional standing.",
      },
    ]);
  });

  it("says none plainly", () => {
    expect(summaryLines(undefined)).toEqual([
      { kind: "text", text: "Requisites: none." },
    ]);
  });
});

describe("groupLabel", () => {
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
  });
});

describe("long choices", () => {
  it("names the first options and counts the rest, by subject when one", () => {
    const math = ["320", "340", "341", "345", "375", "531"].map((number) =>
      course(`MATH ${number}`),
    );
    expect(lines(all(course("COMP SCI 300"), any(...math)))).toEqual([
      {
        kind: "text",
        text: "Requisites: COMP SCI 300 and one MATH course (MATH 320, 340, 341, or 3 others).",
      },
    ]);
    const mixed = [
      course("STAT 311"),
      course("STAT 324"),
      course("MATH 331"),
      course("E C E 331"),
      course("STAT 340"),
    ];
    expect(lines(any(...mixed))).toEqual([
      {
        kind: "text",
        text: "Requisites: one of STAT 311, 324, MATH 331, or 2 others.",
      },
    ]);
  });

  it("keeps a way through courses first, even after a single course", () => {
    // "COMP SCI 300 or (COMP SCI 200 and 220)": the boxes show the pair as
    // the main way, so the sentence does too.
    expect(
      lines(
        any(
          course("COMP SCI 300"),
          all(course("COMP SCI 200"), course("COMP SCI 220")),
        ),
      ),
    ).toEqual([
      { kind: "text", text: "Requisites: COMP SCI 200 and 220." },
      { kind: "text", text: "Or instead: COMP SCI 300." },
    ]);
  });

  it("counts other ways that would blur and with or", () => {
    expect(
      lines(
        any(
          all(course("A 1"), course("A 2")),
          all(course("B 1"), course("B 2")),
          standing,
        ),
      ),
    ).toEqual([
      { kind: "text", text: "Requisites: A 1 and 2." },
      {
        kind: "text",
        text: "There are also 2 other ways to meet them, shown below.",
      },
    ]);
  });
});

describe("requiredForSentence", () => {
  it("counts courses and subjects, or says there are none", () => {
    expect(requiredForSentence("MATH 221", 48, 9, "2026-27")).toBe(
      "48 courses in 9 subjects list MATH 221 as a requisite.",
    );
    expect(requiredForSentence("COMP SCI 540", 0, 0, undefined)).toBe(
      "No course in UW-Madison's course catalog lists COMP SCI 540 as a requisite.",
    );
    expect(requiredForSentence("COMP SCI 540", 0, 0, "2026-27")).toBe(
      "No course in the 2026-27 catalog lists COMP SCI 540 as a requisite.",
    );
  });
});
