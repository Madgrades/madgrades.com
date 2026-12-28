import { describe, expect, it } from "vitest";
import type { GroupRule } from "../../../domain/program/major.ts";
import { groupSummary, shortWords } from "./group-summary.ts";
import type { GroupSection, OptionEntry } from "./major-sections.ts";

const option = (...listings: string[]): OptionEntry => ({
  courses: listings.map((listing) => ({
    listing,
    codes: [listing],
    title: listing,
    href: undefined,
    numberReused: false,
    grades: undefined,
    taken: 0,
    lastTerm: undefined,
  })),
  note: undefined,
});

const group = (
  rule: GroupRule,
  lines: readonly (readonly OptionEntry[])[],
  ranges: GroupSection["ranges"] = [],
): GroupSection => ({
  kind: "list",
  id: "group-1",
  heading: "Core",
  sentence: undefined,
  credits: undefined,
  rule,
  lines,
  ranges,
  notes: [],
  option: false,
  counted: false,
  alsoNeeded: false,
  lineCredits: false,
});

const singles = (count: number) =>
  Array.from({ length: count }, (_, index) => [option(`C ${String(index)}`)]);

describe("groupSummary", () => {
  it("names up to 4 courses a group needs, and counts more", () => {
    expect(
      groupSummary(
        group({ kind: "all" }, [[option("MATH 221")], [option("MATH 222")]]),
      ),
    ).toEqual({ kind: "listed", codes: ["MATH 221", "MATH 222"] });
    expect(groupSummary(group({ kind: "all" }, singles(5)))).toEqual({
      kind: "all",
      count: 5,
    });
  });

  it("counts lines when one of them is a choice", () => {
    expect(
      groupSummary(
        group({ kind: "all" }, [[option("A"), option("B")], [option("C")]]),
      ),
    ).toEqual({ kind: "allLines", count: 2 });
  });

  it("reads one line of choices as a pick", () => {
    expect(
      groupSummary(group({ kind: "all" }, [[option("A"), option("B")]])),
    ).toEqual({ kind: "pick", count: 1, total: 2, pairs: false });
  });

  it("says how many of how many for a pick", () => {
    expect(
      groupSummary(group({ kind: "courses", count: 1 }, singles(5))),
    ).toEqual({ kind: "pick", count: 1, total: 5, pairs: false });
    expect(
      groupSummary(
        group({ kind: "courses", count: 1 }, [
          [option("A")],
          [option("B", "C")],
        ]),
      ),
    ).toEqual({ kind: "pick", count: 1, total: 2, pairs: true });
  });

  it("counts a credits group's courses, unless it has ranges", () => {
    expect(
      groupSummary(group({ kind: "credits", count: 12 }, singles(60))),
    ).toEqual({ kind: "credits", count: 12, total: 60, choices: false });
    // Courses joined by "or" are one row, here as in the list.
    expect(
      groupSummary(
        group({ kind: "credits", count: 12 }, [
          [option("A"), option("B")],
          [option("C")],
        ]),
      ),
    ).toEqual({ kind: "credits", count: 12, total: 2, choices: true });
    expect(
      groupSummary(
        group({ kind: "credits", count: 12 }, singles(3), [
          { subject: "COMP SCI", first: 400, last: 679 },
        ]),
      ),
    ).toEqual({
      kind: "credits",
      count: 12,
      total: undefined,
      choices: false,
    });
  });

  it("says 2 for a Pick 2, and keeps a line's alternatives as one choice", () => {
    expect(
      groupSummary(group({ kind: "courses", count: 2 }, singles(5))),
    ).toMatchObject({ kind: "pick", count: 2, total: 5 });
    // Computer Sciences: 2 of 12 lines, one of them COMP SCI 536 or 538.
    expect(
      groupSummary(
        group({ kind: "courses", count: 2 }, [
          [option("A"), option("B")],
          ...singles(2),
        ]),
      ),
    ).toMatchObject({ kind: "pick", count: 2, total: 3 });
  });

  it("counts a choice that is no course as an option", () => {
    const pick = group({ kind: "courses", count: 1 }, singles(2));
    expect(groupSummary({ ...pick, notes: ["AP score of 4"] })).toEqual({
      kind: "pick",
      count: 1,
      total: 3,
      pairs: true,
    });
  });

  it("names a choice of one from up to 4 courses", () => {
    expect(
      groupSummary(group({ kind: "courses", count: 1 }, singles(4))),
    ).toEqual({ kind: "either", codes: ["C 0", "C 1", "C 2", "C 3"] });
  });
});

describe("groupSummary without a rule", () => {
  const unstated: GroupRule = { kind: "unstated" };

  it("names up to 4 courses, and counts more", () => {
    expect(groupSummary(group(unstated, singles(2)))).toEqual({
      kind: "names",
      codes: ["C 0", "C 1"],
      choice: false,
    });
    expect(groupSummary(group(unstated, singles(15)))).toEqual({
      kind: "counts",
      total: 15,
      pairs: false,
    });
  });

  it('counts lines whose "or" or "with" a list of names would lose', () => {
    expect(
      groupSummary(
        group(unstated, [[option("A"), option("B")], [option("C")]]),
      ),
    ).toEqual({ kind: "counts", total: 3, pairs: false });
    expect(
      groupSummary(group(unstated, [[option("A", "B")], [option("C")]])),
    ).toEqual({ kind: "counts", total: 2, pairs: true });
  });

  it("names a pair that is all there is", () => {
    expect(groupSummary(group(unstated, [[option("A", "B")]]))).toEqual({
      kind: "names",
      codes: ["A", "B"],
      choice: false,
    });
  });

  it("names one row's choices as choices, and counts more", () => {
    const row = (count: number) => group(unstated, [singles(count).flat()]);
    expect(groupSummary(row(2))).toEqual({
      kind: "names",
      codes: ["C 0", "C 1"],
      choice: true,
    });
    expect(groupSummary(row(5))).toEqual({
      kind: "oneOf",
      total: 5,
      pairs: false,
    });
  });

  it("repeats nothing of a text with a list, or a very long one", () => {
    const asks = "Students must take 24 credits of electives.";
    expect(shortWords(asks)).toBe(asks);
    expect(shortWords(`${asks}\n\u2022 One lab`)).toBeUndefined();
    expect(
      shortWords(`${asks} ${"Plan ahead. ".repeat(12)}\u2022 One lab`),
    ).toBeUndefined();
    expect(shortWords(`${asks} ${"Plan ahead. ".repeat(60)}`)).toBeUndefined();
  });

  it("repeats the Guide's sentence when it is short", () => {
    const said = (sentence: string) =>
      groupSummary({ ...group(unstated, singles(9)), sentence }).kind;
    expect(said("Complete at least one course")).toBe("sentence");
    expect(said("x".repeat(181))).toBe("counts");
  });

  it("repeats of a long text the sentence that asks for a number", () => {
    const asks = "Students must take one course from each area.";
    expect(
      groupSummary({
        ...group(unstated, singles(9)),
        sentence: `${"History covers every era and place. ".repeat(6)}${asks}`,
      }),
    ).toEqual({ kind: "sentence", text: asks });
  });

  it("sends a list of only a range to the list", () => {
    expect(
      groupSummary(
        group(unstated, [], [{ subject: "BIOLOGY", first: 300, last: 699 }]),
      ),
    ).toEqual({ kind: "seeList" });
  });
});
