import { describe, expect, it } from "vitest";
import { askingWords, asksForNumber } from "./counted-lists.ts";
import type { RequirementGroup } from "./major.ts";
import { requirementOutline } from "./requirement-outline.ts";

describe("asksForNumber", () => {
  it.each([
    "At minimum, history majors must complete one course from four of the eight geographic breadth categories",
    "Of these, three courses are required",
    "Complete two classes",
  ])("finds the number wherever it stands: %s", (sentence) => {
    expect(asksForNumber(sentence)).toBe(true);
  });

  it("needs both a number and a demand", () => {
    expect(asksForNumber("These two courses are popular")).toBe(false);
    expect(asksForNumber("Students must plan ahead")).toBe(false);
  });
});

describe("askingWords", () => {
  it("keeps the sentences that ask for a number, and C.E. whole", () => {
    expect(
      askingWords(
        "History covers all eras. Students must take one course before C.E. 1500. Ask an advisor:",
      ),
    ).toBe("Students must take one course before C.E. 1500.");
  });

  it("keeps the name before each, which tells them apart", () => {
    const named =
      "United States or European History: Complete 3 credits from the list of courses below. Global Perspectives: Complete 3 credits from the list of courses below.";
    expect(askingWords(`These may count twice. ${named}`)).toBe(named);
  });
});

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

/** Whether each list's number is said above it. */
const counted = (...groups: RequirementGroup[]) =>
  requirementOutline(groups).flatMap((section) =>
    section.entries.flatMap((entry) =>
      entry.kind === "list" ? [entry.counted] : [],
    ),
  );

describe("lists a sentence above already counts", () => {
  const areas =
    "Complete one course from three different area groups in this order.";

  it("counts every list under the sentence", () => {
    expect(
      counted(
        group(1, "BREADTH", areas),
        group(2, "BREADTH", "Biological", ["A 1", "A 2"]),
        group(3, "BREADTH", "Clinical", ["B 1", "B 2"]),
      ),
    ).toEqual([true, true]);
  });

  it("goes on over the next sentence, which counts something else", () => {
    expect(
      counted(
        group(1, "BREADTH", areas),
        group(2, "BREADTH", "One elective course other than those listed."),
        group(3, "BREADTH", "Biological", ["A 1", "A 2"]),
      ),
    ).toEqual([true]);
  });

  it("counts the sections under it, but not the Guide's next heading", () => {
    expect(
      counted(
        group(1, "BREADTH", areas),
        group(2, "Biological", "", ["A 1", "A 2"]),
        group(3, "RESEARCH", "", ["B 1", "B 2"]),
      ),
    ).toEqual([true, false]);
  });

  it("says nothing of a list no sentence counts", () => {
    expect(
      counted(
        group(1, "BREADTH", "Students must plan these with an advisor."),
        group(2, "BREADTH", "Biological", ["A 1", "A 2"]),
      ),
    ).toEqual([false]);
  });

  const list = (number: number, section: string, label = "") =>
    group(number, section, label, ["A 1", "A 2"]);
  const credits = (entry: RequirementGroup): RequirementGroup => ({
    ...entry,
    credits: { min: 4, max: 9 },
  });

  it("counts lists further down that a sentence points to by name", () => {
    expect(
      counted(
        group(1, "CORE", "Group A: Complete one course (see list below)."),
        group(2, "CORE", "Group B: Complete one course (see list below)."),
        list(3, "SOCIAL SCIENCE GROUP A"),
        list(4, "SOCIAL SCIENCE GROUP B"),
        list(5, "SOCIAL SCIENCE GROUP C"),
      ),
    ).toEqual([true, true, false]);
  });

  it("counts a list whose name a row with credits starts", () => {
    expect(
      counted(
        credits(group(1, "CORE", "Advanced Physics Electives")),
        list(2, "ADVANCED PHYSICS ELECTIVE COURSES"),
        list(3, "OTHER ADVANCED PHYSICS ELECTIVES"),
      ),
    ).toEqual([true, false]);
  });

  it("counts the sections under a sentence that ends a section", () => {
    const four = "Complete one course from four of these areas.";
    expect(
      counted(
        list(1, "ELECTIVES", "Design"),
        group(2, "ELECTIVES", four),
        list(3, "Structural"),
        list(4, "Transportation"),
      ),
    ).toEqual([false, true, true]);
    // One before a list of its own is about that list.
    expect(
      counted(
        group(1, "ELECTIVES", four),
        list(2, "ELECTIVES", "Design"),
        list(3, "Structural"),
      ),
    ).toEqual([true, false]);
  });

  it("ends at headings that are part of another requirement", () => {
    const each = "1 course from each area";
    expect(
      counted(
        group(1, "APPROACHES", each),
        list(2, "Humanities"),
        list(3, "ISSUE AREAS: Global"),
        list(4, "ISSUE AREAS: Sexuality"),
      ),
    ).toEqual([true, false, false]);
    expect(
      counted(
        group(1, "APPROACHES", each),
        list(2, "APPROACHES: Humanities"),
        list(3, "ISSUE AREAS: Global"),
      ),
    ).toEqual([true, false]);
    // Regions that are all part of a heading of their own are the areas.
    expect(
      counted(
        group(1, "REGIONS", each),
        list(2, "AFRICA: Language Courses"),
        list(3, "EAST ASIA: Language Courses"),
      ),
    ).toEqual([true, true]);
  });

  it("counts no requirement of its own after the areas", () => {
    expect(
      counted(
        group(1, "CORE", "Select 9 credits from one of these areas."),
        list(2, "CORE", "Design and Culture"),
        list(3, "CORE", "Career Readiness"),
      ),
    ).toEqual([true, false]);
    expect(
      counted(
        group(1, "ELECTIVES", "Complete one course from three areas."),
        list(2, "Power"),
        list(3, "Capstone"),
      ),
    ).toEqual([true, false]);
  });

  it("takes 'the following' for the next list alone, without a name", () => {
    const following = "Complete at least 5 credits from the following.";
    expect(
      counted(
        group(1, "CORE", following),
        list(2, "CORE"),
        list(3, "CORE", "Studio Core"),
      ),
    ).toEqual([true, false]);
    expect(
      counted(group(1, "CORE", following), list(2, "CORE", "Studio Core")),
    ).toEqual([false]);
  });

  it("leaves a section that says itself how many, and goes on after it", () => {
    expect(
      counted(
        group(1, "ELECTIVES", "Complete one course from three of the areas."),
        list(2, "Power"),
        group(3, "Laboratory", "Students must plan two of these ahead."),
        list(4, "Laboratory"),
        list(5, "Controls"),
      ),
    ).toEqual([true, false, true]);
  });
});
