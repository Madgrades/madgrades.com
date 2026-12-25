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
});
