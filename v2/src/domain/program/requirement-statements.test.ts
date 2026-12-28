import { describe, expect, it } from "vitest";
import type { RequirementGroup } from "./major.ts";
import { requirementOutline } from "./requirement-outline.ts";

type Rule = RequirementGroup["rule"];
const unstated: Rule = { kind: "unstated" };
const all: Rule = { kind: "all" };
const courses = (count: number): Rule => ({ kind: "courses", count });
const credits = (min: number, max = min) => ({ credits: { min, max } });

let next = 0;
/** A group, one single-course line per listing. */
const group = (
  label: string,
  rule: Rule = unstated,
  listings: readonly string[] = [],
  more: Partial<RequirementGroup> = {},
): RequirementGroup => ({
  number: next++,
  section: "CORE",
  label,
  rule,
  credits: undefined,
  lines: listings.map((listing) => ({
    ownCredits: true,
    options: [{ listings: [listing], title: "" }],
  })),
  ranges: [],
  ...more,
});
/** A choice, whose courses have no credits of their own. */
const choice = (label: string, ...listings: string[]) =>
  group(label, courses(1), [], {
    ...credits(3, 4),
    lines: listings.map((listing) => ({
      ownCredits: false,
      options: [{ listings: [listing], title: "" }],
    })),
  });
const entriesOf = (...groups: RequirementGroup[]) =>
  requirementOutline(groups).flatMap((section) => section.entries);

describe("requirementOutline: total lines", () => {
  it("closes a table with its total, which heads nothing", () => {
    expect(
      entriesOf(
        group("Electives", unstated, [], credits(12)),
        group("Total Credits", unstated, [], credits(64, 70)),
        group("", all, ["A 1", "A 2"]),
      ),
    ).toMatchObject([
      { kind: "statement", name: "Electives" },
      {
        kind: "total",
        sentence: "Total Credits",
        credits: { min: 64, max: 70 },
      },
      { kind: "list", name: undefined },
    ]);
  });

  it("knows a total whose number is in its label", () => {
    expect(entriesOf(group("Total Credits: 13"))).toMatchObject([
      { kind: "total", sentence: "Total Credits: 13" },
    ]);
  });

  it("keeps a row that says how many credits the degree takes", () => {
    expect(
      entriesOf(group("Total Credits: Complete at least 120 credits.")),
    ).toMatchObject([
      {
        kind: "statement",
        name: "Total Credits",
        sentence: "Complete at least 120 credits.",
        asks: false,
      },
    ]);
  });

  it("counts the lists above and below a total alike", () => {
    expect(
      requirementOutline([
        group("Choose one course from each of the following areas:"),
        group("Total Credits", unstated, [], credits(18)),
        group("Manufacturing", unstated, ["A 1", "A 2"]),
      ])[0]?.entries.at(-1),
    ).toMatchObject({ kind: "list", counted: true });
  });
});

describe("requirementOutline: rows after a choice", () => {
  it("needs them as well, apart from the choice's name", () => {
    // Dance: 355, 365 and 374 after Design.
    expect(
      entriesOf(
        choice("Design - Complete one of the following:", "ART 1", "ART 2"),
        group("", unstated, ["DANCE 355", "DANCE 365"]),
      ),
    ).toMatchObject([
      { name: "Design", alsoNeeded: false },
      { name: undefined, rule: all, alsoNeeded: true },
    ]);
  });

  it("gives them no heading after a choice without a name", () => {
    expect(
      entriesOf(
        choice("Select one of the following:", "A 1", "A 2"),
        group("", unstated, ["B 1", "B 2"]),
      ),
    ).toMatchObject([
      { name: undefined },
      { name: undefined, rule: all, alsoNeeded: false },
    ]);
  });

  it("knows a choice whose credits stand on its one row", () => {
    // Mechanical Engineering: CHEM 103, 104 or 109, then COMP SCI 220 and
    // PHYSICS 202, all in one group with credits on each row.
    const row = (...listings: string[]) => ({
      ownCredits: true,
      options: listings.map((listing) => ({ listings: [listing], title: "" })),
    });
    expect(
      entriesOf(
        group("Select one of the following:", unstated, [], {
          lines: [row("C 103", "C 104", "C 109"), row("CS 220"), row("P 202")],
        }),
      ),
    ).toMatchObject([
      { rule: courses(1), lines: [{}] },
      { rule: all, lines: [{}, {}], alsoNeeded: false },
    ]);
    // Mathematics: a limit over one row of choices asks for no choice.
    expect(
      entriesOf(
        group("At most one course in Probability may be used.", unstated, [], {
          lines: [row("M 431", "M 309")],
        }),
        group("", unstated, ["M 310", "M 321"]),
      )[1],
    ).toMatchObject({ rule: unstated });
  });

  it("doesn't take a named list with credits for a choice", () => {
    // Naval Science: ten labs, with no word on how many.
    expect(
      entriesOf(
        { ...choice("Naval Laboratory", "N 175", "N 176"), rule: unstated },
        group("", unstated, ["N 101", "N 201"]),
      )[1],
    ).toMatchObject({ rule: unstated, alsoNeeded: false });
  });

  it("needs them after any list where the section is of required courses", () => {
    const section = "REQUIRED COURSES:";
    expect(
      entriesOf(
        {
          ...choice("Naval Laboratory", "N 175", "N 176"),
          rule: unstated,
          section,
        },
        group("", unstated, ["N 101", "N 102"], { section }),
      )[1],
    ).toMatchObject({ rule: { kind: "all" } });
  });

  it("says nothing of rows after a list that has no choice", () => {
    expect(
      entriesOf(
        group("", unstated, ["A 1", "A 2"]),
        group("", unstated, ["B 1", "B 2"]),
      )[1],
    ).toMatchObject({ rule: unstated, alsoNeeded: false });
  });
});

describe("requirementOutline: named rows", () => {
  it("splits a name from its sentence, with or without a verb first", () => {
    expect(
      entriesOf(
        group("Ethnic Studies: Complete 3 credits with the Designation."),
        group("Science Elective(s): If needed, complete a course."),
        group("Group A: complete one course (see list below)"),
      ),
    ).toMatchObject([
      {
        name: "Ethnic Studies",
        sentence: "Complete 3 credits with the Designation.",
      },
      {
        name: "Science Elective(s)",
        sentence: "If needed, complete a course.",
        asks: true,
      },
      { name: "Group A", sentence: "Complete one course (see list below)" },
    ]);
  });

  it("doesn't put a row with credits under the row before it", () => {
    // Forest Science: the additional credits aren't the capstone's.
    expect(
      entriesOf(
        group("Capstone", unstated, [], credits(3)),
        group(
          "Additional credits required to meet University General Education",
          unstated,
          [],
          credits(42),
        ),
      )[1],
    ).toMatchObject({ name: undefined });
  });

  it("asks for nothing where it only allows", () => {
    expect(
      entriesOf(
        group("Up to three credits of A 1 may be used."),
        group("Up to six credits can be taken from Business classes."),
        group("Students may only earn credit for M 320 or M 340, not both."),
        group("Students may also propose any class. An advisor reviews it."),
      ),
    ).toMatchObject([
      { asks: false },
      { asks: false },
      { asks: false },
      { asks: false },
    ]);
  });

  it("asks for nothing in a kind of course that adds to a list", () => {
    const any = [group("Any ART course"), group("Any DANCE course")];
    expect(
      entriesOf(group("Fine Arts Courses", unstated, ["A 1", "A 2"]), ...any),
    ).toMatchObject([{ kind: "list" }, { asks: false }, { asks: false }]);
    // With no list above, or credits of its own, it is what is asked for.
    expect(entriesOf(...any)).toMatchObject([{ asks: true }, { asks: true }]);
    expect(
      entriesOf(
        group("Core", unstated, ["A 1", "A 2"]),
        group("Any engineering course", unstated, [], credits(2)),
      )[1],
    ).toMatchObject({ asks: true });
  });

  it("knows the sections of grade and residence rules", () => {
    const limits = (section: string) =>
      requirementOutline([
        group("\u2022 2.000 GPA in all major courses", unstated, [], {
          section,
        }),
      ])[0]?.limits;
    expect(limits("RESIDENCE AND QUALITY OF WORK")).toBe(true);
    expect(limits("GRADUATION REQUIREMENTS")).toBe(true);
    expect(limits("MAJOR REQUIREMENTS")).toBe(false);
  });
});
