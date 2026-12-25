import { describe, expect, it } from "vitest";
import type { RequirementGroup } from "./major.ts";
import { requirementOutline } from "./requirement-outline.ts";

const group = (
  number: number,
  section: string,
  label: string,
  listings: readonly string[] = [],
): RequirementGroup => ({
  number,
  section,
  label,
  rule: { kind: "unstated" },
  credits: undefined,
  lines: listings.map((listing) => ({
    ownCredits: false,
    options: [{ listings: [listing], title: "" }],
  })),
  ranges: [],
});

/** The footnotes of each section, by the section's name. */
const footnotes = (...groups: RequirementGroup[]) =>
  requirementOutline(groups).flatMap(({ name, entries }) =>
    entries.flatMap((entry) =>
      entry.kind === "statement" && entry.footnote
        ? [[name, entry.sentence]]
        : [],
    ),
  );

describe("footnotes", () => {
  const core = group(1, "CORE", "", ["A 100", "A 200"]);

  it.each([
    "MATH 320: MATH 319 and MATH 340 together also count.",
    "ART HIST 305, ART HIST/ASIAN 379: Either may count once.",
    "E M A 201 & E M A 202, GEN&WS 101: These replace PHYSICS 201.",
    "MATH 221, Core Sequence: Begins in the fall only.",
    "Core Sequence: Note that it begins in the fall only.",
  ])("are whole, and ask for nothing: %s", (label) => {
    const groups = [
      core,
      group(2, "CORE", "Core Sequence", ["B 100", "B 200"]),
      group(3, "CORE", label),
    ];
    expect(footnotes(...groups)).toEqual([["Core", label]]);
    expect(requirementOutline(groups)[0]?.entries.at(-1)).toMatchObject({
      name: undefined,
      asks: false,
    });
  });

  it.each([
    "Ethnic Studies: Complete 3 credits",
    "Humanities: Courses to total 9 credits.",
    "Fine Arts: Complete 2 credits from the list below.",
    "Students must take MATH 320: it is required.",
  ])("are no rows with a name of their own: %s", (label) => {
    expect(
      footnotes(
        group(1, "Humanities", label),
        group(2, "Humanities", "Fine Arts", ["A 100", "A 200"]),
      ),
    ).toEqual([]);
  });

  it("stay in the section above when their heading says nothing", () => {
    const note = "A 100: A 100 may count once.";
    expect(
      footnotes(core, group(2, "REQUIREMENTS FOR THE MAJOR", note)),
    ).toEqual([["Core", note]]);
  });

  /** Each section's name and the numbers of its entries. */
  const outline = (...groups: RequirementGroup[]) =>
    requirementOutline(groups).map(({ name, entries }) => [
      name,
      entries.map((entry) => entry.number),
    ]);

  it("stand first under their heading when they open its section", () => {
    const first = [
      core,
      group(2, "Electives", "A 100: A 100 may count once."),
      group(3, "Electives", "A 200: A 200 may count once."),
      group(4, "Electives", "", ["B 100", "B 200"]),
    ];
    expect(outline(...first)).toEqual([
      ["Core", [1]],
      ["Electives", [2, 3, 4]],
    ]);
    // Also at the top of the page, and under a heading that says nothing.
    expect(outline(...first.slice(1))).toEqual([["Electives", [2, 3, 4]]]);
    expect(
      outline(
        core,
        group(2, "REQUIREMENTS", "A 100: A 100 may count once."),
        group(3, "REQUIREMENTS", "", ["B 100", "B 200"]),
      ),
    ).toEqual([
      ["Core", [1]],
      ["Requirements", [2, 3]],
    ]);
  });

  it("stand alone under a heading that has nothing else", () => {
    expect(
      outline(
        core,
        group(2, "Notes", "A 100: A 100 may count once."),
        group(3, "Notes", "A 200: A 200 may count once."),
        group(4, "Electives", "", ["B 100", "B 200"]),
      ),
    ).toEqual([
      ["Core", [1]],
      ["Notes", [2, 3]],
      ["Electives", [4]],
    ]);
  });

  it("go back under the heading they stand under", () => {
    const note = "A 100: A 100 may count once.";
    expect(
      footnotes(
        core,
        group(2, "Electives", "", ["B 100", "B 200"]),
        group(3, "CORE", note),
      ),
    ).toEqual([["Core", note]]);
  });

  it("goes on with the bullets right after it", () => {
    const note = group(2, "CORE", "A 100: Counts here.");
    const more = "\u2022 Only 3 credits of independent study may count.";
    expect(footnotes(core, note, group(3, "CORE", more))).toEqual([
      ["Core", `A 100: Counts here.\n${more}`],
    ]);
    // Bullets after anything else are a statement of their own.
    const other = group(3, "CORE", "", ["A 300"]);
    expect(footnotes(core, note, other, group(4, "CORE", more))).toEqual([
      ["Core", "A 100: Counts here."],
    ]);
    expect(footnotes(core, note, group(3, "DEPTH", more))).toHaveLength(1);
  });
});
