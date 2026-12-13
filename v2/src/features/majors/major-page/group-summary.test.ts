import { describe, expect, it } from "vitest";
import type { GroupRule } from "../../../domain/program/major.ts";
import { groupSummary } from "./group-summary.ts";
import type { GroupSection, OptionEntry } from "./major-sections.ts";

const option = (...listings: string[]): OptionEntry => ({
  courses: listings.map((listing) => ({
    listing,
    codes: [listing],
    title: listing,
    href: undefined,
    grades: undefined,
    courseId: undefined,
    taken: 0,
  })),
});

const group = (
  rule: GroupRule,
  lines: readonly (readonly OptionEntry[])[],
  ranges: GroupSection["ranges"] = [],
): GroupSection => ({
  id: "group-1",
  heading: "Core",
  rule,
  lines,
  ranges,
  pieced: false,
  notes: [],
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
    ).toEqual({ kind: "credits", count: 12, total: 60 });
    expect(
      groupSummary(
        group({ kind: "credits", count: 12 }, singles(3), [
          { subject: "COMP SCI", first: 400, last: 679 },
        ]),
      ),
    ).toEqual({ kind: "credits", count: 12, total: undefined });
  });

  it("counts an unread list's courses", () => {
    expect(groupSummary(group({ kind: "unstated" }, singles(15)))).toEqual({
      kind: "unstated",
      total: 15,
    });
  });
});
