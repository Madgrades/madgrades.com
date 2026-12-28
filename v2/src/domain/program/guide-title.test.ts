import { describe, expect, it } from "vitest";
import { isOtherCourse, pairNote, shownTitle } from "./guide-title.ts";
import type { MajorCourse } from "./major.ts";

const card = (
  listing: string,
  titles: readonly string[],
  inCatalog = false,
): MajorCourse => ({
  listing,
  course: {
    id: "a",
    code: "abcd",
    number: "1",
    subjectCodes: [],
    title: titles[0] ?? "",
    graded: 0,
    averageGraded: 0,
    gpa: undefined,
  },
  titles,
  inCatalog,
  grades: { kind: "none" },
  lastTerm: undefined,
});

const isOther = (listing: string, guide: string, ...ours: string[]) =>
  isOtherCourse(listing, guide, card(listing, ours));

describe("isOtherCourse", () => {
  it("tells a number's new course from its old one", () => {
    // The subject's own name, in both, says nothing.
    expect(
      isOther(
        "PSYCH 507",
        "Introduction to Clinical Psychology",
        "Psychology of Personality",
      ),
    ).toBe(true);
  });

  it.each([
    ["A 1", "Cognitive Neuroscience of Aging", "Cog Neurosci&Aging"],
    ["A 1", "Food for Thought", "FoodThought"],
    ["A 1", "Statistical Methods", "Statistics for Biology"],
    ["A 1", "Woodcuts", "Special Topics in Art"],
    ["A 1", "Global Health", "Directed Study"],
    ["A 1", "Seminar", "Colloquium in History"],
  ])("keeps one course under two titles: %s %s", (listing, guide, ours) => {
    expect(isOther(listing, guide, ours)).toBe(false);
  });

  it("compares with every title the course has had", () => {
    expect(isOther("A 1", "Marketing Research", "Consumer Insight")).toBe(true);
    expect(
      isOther("A 1", "Marketing Research", "Consumer Insight", "Market Data"),
    ).toBe(false);
  });

  it("trusts a catalog that describes our course", () => {
    expect(
      isOtherCourse(
        "A 1",
        "Marketing Research",
        card("A 1", ["Consumer Insight"], true),
      ),
    ).toBe(false);
  });

  it("knows nothing of a course Madgrades doesn't have", () => {
    expect(
      isOtherCourse("A 1", "Marketing Research", {
        ...card("A 1", []),
        course: undefined,
      }),
    ).toBe(false);
  });
});

describe("shownTitle", () => {
  it("shows the Guide's title with the bracket a rule depends on", () => {
    const guide = "The Historian's Craft (Cold War on Ice: 1972)";
    expect(shownTitle(guide, "The Historian's Craft")).toBe(guide);
    expect(shownTitle("Biology (may be repeated)", "Biology")).toBe(
      "Biology (may be repeated)",
    );
  });

  it("shows ours when the Guide's is missing or was read wrong", () => {
    expect(shownTitle("", "Statics")).toBe("Statics");
    expect(shownTitle("Statics cannot be taken for credit", "Statics")).toBe(
      "Statics",
    );
    expect(shownTitle("Statics https://guide.wisc.edu", "")).toBe(
      "Statics https://guide.wisc.edu",
    );
  });
});

describe("pairNote", () => {
  it("gives the Guide's bracket after courses taken together", () => {
    expect(pairNote("Physics and Physics (recommended)", ["Physics"])).toBe(
      "recommended",
    );
    expect(pairNote("Physics and Physics", ["Physics"])).toBeUndefined();
    expect(pairNote("Physics (Lab)", ["Physics (Lab)"])).toBeUndefined();
  });
});
