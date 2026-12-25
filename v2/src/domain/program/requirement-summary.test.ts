import { describe, expect, it } from "vitest";
import type { RequirementGroup } from "./major.ts";
import { requirementOutline } from "./requirement-outline.ts";

const row = (
  number: number,
  label: string,
  credits?: number,
  section = "SUMMARY OF REQUIREMENTS",
): RequirementGroup => ({
  number,
  section,
  label,
  rule: { kind: "unstated" },
  credits: credits === undefined ? undefined : { min: credits, max: credits },
  lines: [],
  ranges: [],
});

/** The words of what is left of the table that sums the major up. */
const left = (...groups: RequirementGroup[]) =>
  requirementOutline(groups)
    .filter((section) => section.summary)
    .flatMap((section) =>
      section.entries.map((entry) => [
        entry.name ?? entry.sentence,
        entry.credits?.min,
      ]),
    );

describe("the table that sums a major up", () => {
  const science = row(1, "Science", 32);
  const total = row(3, "Total Credits", 128);
  const below = row(4, "Select two science courses", 8, "SCIENCE");

  it("keeps the total and the free electives no section has", () => {
    expect(left(science, row(2, "Free Electives", 4), total, below)).toEqual([
      ["Free Electives", 4],
      ["Total Credits", 128],
    ]);
  });

  it("leaves out free electives with a section of their own", () => {
    const own = row(5, "Select 4 credits", 4, "FREE ELECTIVES");
    expect(left(science, row(2, "Free Electives", 4), total, own)).toEqual([
      ["Total Credits", 128],
    ]);
  });

  it("leaves out a total that a table below has", () => {
    const totalOf = (credits: number) =>
      row(5, "Total Credits", credits, "SCIENCE");
    expect(left(science, total, below, totalOf(128))).toEqual([]);
    expect(left(science, total, below, totalOf(8))).toEqual([
      ["Total Credits", 128],
    ]);
  });

  it("keeps a footnote about its rows", () => {
    const note = "Science: Fewer than 30 credits need more.";
    expect(left(science, row(2, note), total, below)).toEqual([
      [note, undefined],
      ["Total Credits", 128],
    ]);
  });
});
