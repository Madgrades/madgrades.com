import { describe, expect, it } from "vitest";
import type {
  GroupSection,
  PageEntry,
  StatementSection,
} from "./major-sections.ts";
import { runText } from "./requirement-copy.ts";
import { sectionBlocks } from "./statement-runs.ts";

const says = (
  heading: string | undefined,
  sentence: string | undefined,
  more: Partial<StatementSection> = {},
): StatementSection => ({
  kind: "statement",
  id: "group-1",
  heading,
  sentence,
  credits: undefined,
  asks: true,
  offers: undefined,
  footnote: false,
  ...more,
});
const list = (heading: string | undefined): GroupSection => ({
  kind: "list",
  id: "group-2",
  heading,
  sentence: undefined,
  credits: undefined,
  rule: { kind: "unstated" },
  lines: [],
  ranges: [],
  notes: [],
  option: false,
  counted: false,
  alsoNeeded: false,
  lineCredits: false,
});
const total: PageEntry = {
  kind: "total",
  id: "group-3",
  heading: undefined,
  sentence: "Total Credits",
  credits: { min: 64, max: 70 },
};
/** Each block as how many statements it runs together, or 1. */
const sizes = (...entries: PageEntry[]) =>
  sectionBlocks(entries).map((block) =>
    block.kind === "run" ? block.statements.length : 1,
  );
const rowOf = (name: string) =>
  says(name, "Complete 3 credits from the list of courses below.");

describe("sectionBlocks", () => {
  it("runs statements together up to a list or a total", () => {
    expect(
      sizes(rowOf("Ethnic Studies"), rowOf("Global"), list("Global Courses")),
    ).toEqual([2, 1]);
    expect(
      sizes(says("Core", undefined), says("Depth", undefined), total),
    ).toEqual([2, 1]);
  });

  it("keeps a heading with the lists under it", () => {
    const lead = says("Culture", "Complete one course from each area");
    expect(
      sizes(says(undefined, "A."), says(undefined, "B."), lead, list("X")),
    ).toEqual([2, 1, 1]);
    expect(
      sizes(says("Core", undefined), says("Core", "Take 12."), list("Core")),
    ).toEqual([1, 1, 1]);
  });

  it("doesn't take a text with bullets of its own for a heading", () => {
    const text = says("Humanities", "Select from: \u2022 ENGL 201");
    expect(sizes(rowOf("Fine Arts"), text, list("Fine Arts Courses"))).toEqual([
      2, 1,
    ]);
  });
});

describe("runText", () => {
  it("names the rows after what they are under", () => {
    expect(
      runText([
        says(undefined, "Complete three requirements. More words."),
        rowOf("Ethnic Studies"),
        rowOf("Global Perspectives"),
      ]),
    ).toBe(
      "<1>Complete three requirements \u00b7 Ethnic Studies, Global Perspectives</1>",
    );
  });

  it("keeps the credits of each name", () => {
    const credits = (count: number) => ({
      credits: { min: count, max: count },
    });
    expect(
      runText([
        says("Genetics Depth", undefined, credits(9)),
        says("Genetics Depth", "See course list below", { asks: false }),
        says("Genetics Breadth", undefined, credits(6)),
        rowOf("Capstone"),
      ]),
    ).toBe(
      "<1>Genetics Depth (9 credits), Genetics Breadth (6 credits), Capstone</1>",
    );
    // A nameless first row keeps its own, unless its words say them.
    const first = (sentence: string) =>
      runText([
        says(undefined, sentence, credits(6)),
        rowOf("Depth"),
        rowOf("Breadth"),
      ]);
    expect(first("Choose any breadth.")).toBe(
      "<1>Choose any breadth (6 credits) \u00b7 Depth, Breadth</1>",
    );
    expect(first("Choose any 6 credits.")).toBe(
      "<1>Choose any 6 credits \u00b7 Depth, Breadth</1>",
    );
  });

  it("shows the first that asks, and doesn't count the others", () => {
    expect(
      runText([
        says(undefined, "A note.", { asks: false }),
        says(undefined, "Six credits of calculus"),
        says(undefined, "Six credits of physics"),
        says(undefined, "At most 5 credits of A 699 can be used."),
      ]),
    ).toBe("<1>Six credits of calculus</1> \u00b7 more below");
  });

  it("says a name's credits and its sentence together", () => {
    expect(
      runText([
        says("Electives", undefined, { credits: { min: 9, max: 9 } }),
        says("Electives", "Any ENGL course"),
      ]),
    ).toBe("<1>Electives: 9 credits \u00b7 Any ENGL course</1>");
  });
});
