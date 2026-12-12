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
        lead: "Requisites: you need all of these.",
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
  it("names a short group by its parts and a long one by its count", () => {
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
    ).toBe("one of 5 courses");
  });
});

describe("requiredForSentence", () => {
  it("counts courses and subjects, or says there are none", () => {
    expect(requiredForSentence("MATH 221", 48, 9, "2026-27")).toBe(
      "48 courses in 9 subjects list MATH 221 as a requisite.",
    );
    expect(requiredForSentence("COMP SCI 540", 0, 0, "2026-27")).toBe(
      "No course in the 2026-27 catalog lists COMP SCI 540 as a requisite.",
    );
  });
});
