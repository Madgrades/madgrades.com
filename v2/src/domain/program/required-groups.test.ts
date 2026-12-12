import { describe, expect, it } from "vitest";
import type { RequirementGroup } from "./major.ts";
import { readGroups } from "./required-groups.ts";

const requiredGroups = (groups: readonly RequirementGroup[]) =>
  readGroups(groups).groups;

const group = (
  number: number,
  section: string,
  label: string,
  rule: RequirementGroup["rule"],
  listings: readonly string[] = [],
): RequirementGroup => ({
  number,
  section,
  label,
  rule,
  lines: listings.map((listing) => ({
    options: [{ listings: [listing], title: "" }],
  })),
  ranges: [],
});

describe("requiredGroups", () => {
  it("leaves out advice, honors and college-wide tables", () => {
    const groups = requiredGroups([
      group(
        1,
        "ECONOMICS",
        "Two Core ECON courses:",
        { kind: "courses", count: 2 },
        ["ECON 301"],
      ),
      group(
        2,
        "PREPARATION FOR PHD PROGRAMS IN ECONOMICS",
        "",
        { kind: "all" },
        ["MATH 521"],
      ),
      group(3, "HONORS IN THE MAJOR REQUIREMENTS", "", { kind: "all" }, [
        "ECON 580",
      ]),
      group(4, "CALS First-Year Seminars", "", { kind: "all" }, [
        "INTER-AG 155",
      ]),
      group(5, "Recommended Electives", "", { kind: "all" }, ["ECON 390"]),
      group(
        6,
        "CHINESE",
        "Interested in the Chinese major? Try these courses",
        { kind: "all" },
        ["CHINESE 101"],
      ),
    ]);
    expect(groups.map((g) => g.number)).toEqual([1]);
  });

  it("joins the wrapped rest of an alternative to the group before it", () => {
    const groups = requiredGroups([
      group(
        4,
        "DATA",
        "Data Ethics: choose one from the following",
        { kind: "courses", count: 1 },
        ["L I S 461"],
      ),
      group(
        5,
        "DATA",
        "or E C E/ Ethics of Data for Engineers",
        { kind: "unstated" },
        ["I SY E 570", "L I S 462"],
      ),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.rule).toEqual({ kind: "courses", count: 1 });
    expect(
      groups[0]?.lines.map((line) => line.options[0]?.listings[0]),
    ).toEqual(["L I S 461", "I SY E 570", "L I S 462"]);
  });

  it("keeps groups joined from pieces out of the order", () => {
    const { groups, pieced } = readGroups([
      group(
        1,
        "DATA",
        "Data Ethics: choose one",
        { kind: "courses", count: 1 },
        ["L I S 461"],
      ),
      group(
        2,
        "DATA",
        "or E C E/ Ethics of Data for Engineers",
        {
          kind: "unstated",
        },
        ["I SY E 570"],
      ),
      group(3, "CORE", "", { kind: "all" }, ["STAT 240"]),
    ]);
    expect(groups.map((g) => g.number)).toEqual([1, 3]);
    expect([...pieced]).toEqual([1]);
  });

  it("gives a rule with no courses the list after it", () => {
    const groups = requiredGroups([
      group(6, "Linear Algebra", "Choose one from the following:", {
        kind: "courses",
        count: 1,
      }),
      group(
        7,
        "Linear Algebra",
        "Only one linear algebra course may count towards the major",
        { kind: "unstated" },
        ["MATH 320", "MATH 340"],
      ),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.rule).toEqual({ kind: "courses", count: 1 });
    expect(groups[0]?.lines).toHaveLength(2);
  });

  it("reads complete both as every course", () => {
    const [modeling] = requiredGroups([
      group(2, "DATA", "Data Modeling: complete both", { kind: "unstated" }, [
        "STAT 240",
        "STAT 340",
      ]),
    ]);
    expect(modeling?.rule).toEqual({ kind: "all" });
  });
  it("reads a long list with no label as unstated", () => {
    const listings = Array.from({ length: 9 }, (_, i) => `BIOLOGY ${i + 300}`);
    const [long] = requiredGroups([
      group(
        1,
        "A. Cellular and Molecular Biology",
        "",
        { kind: "all" },
        listings,
      ),
    ]);
    expect(long?.rule).toEqual({ kind: "unstated" });
  });
  it("reads unlabeled courses under a heading of choices as unstated", () => {
    const groups = requiredGroups([
      group(1, "A. Cellular and Molecular Biology", "", { kind: "all" }, [
        "ZOOLOGY 370",
      ]),
      group(2, "Approved Thesis Sequences", "", { kind: "all" }, [
        "BIOLOGY 681",
      ]),
      group(3, "BASIC COMPUTER SCIENCES", "", { kind: "all" }, [
        "COMP SCI 300",
      ]),
    ]);
    expect(groups.map((g) => g.rule.kind)).toEqual([
      "unstated",
      "unstated",
      "all",
    ]);
  });
});
