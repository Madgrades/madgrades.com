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

const entriesOf = (...groups: RequirementGroup[]) =>
  requirementOutline(groups).flatMap((section) => section.entries);

/** The labels of the table's rows, or of those the page has only here. */
const rows = (groups: RequirementGroup[], onlyHere = false) =>
  entriesOf(...groups)
    .flatMap((entry) => (entry.kind === "summary" ? entry.rows : []))
    .filter((entry) => !onlyHere || entry.onlyHere)
    .map((entry) => [entry.label, entry.credits?.min]);

describe("the table that sums a major up", () => {
  const science = row(1, "Science", 32);
  const free = row(2, "Free Electives", 4);
  const total = row(3, "Total Credits", 128);
  const below = row(4, "Select two science courses", 8, "SCIENCE");

  it("is one entry with every row as printed", () => {
    const exam = row(5, "Fundamentals of Engineering Exam");
    expect(rows([science, free, exam, total, below])).toEqual([
      ["Science", 32],
      ["Free Electives", 4],
      ["Fundamentals of Engineering Exam", undefined],
      ["Total Credits", 128],
    ]);
  });

  it("has the total and the free electives only here", () => {
    expect(rows([science, free, total, below], true)).toEqual([
      ["Free Electives", 4],
      ["Total Credits", 128],
    ]);
  });

  it("knows free electives with a section of their own", () => {
    const own = row(5, "Select 4 credits", 4, "FREE ELECTIVES");
    expect(rows([science, free, total, own], true)).toEqual([
      ["Total Credits", 128],
    ]);
  });

  it("knows a total that a table below has", () => {
    const totalOf = (credits: number) =>
      row(5, "Total Credits", credits, "SCIENCE");
    expect(rows([science, total, below, totalOf(128)], true)).toEqual([]);
    expect(rows([science, total, below, totalOf(8)], true)).toEqual([
      ["Total Credits", 128],
    ]);
  });

  it("keeps a footnote about its rows under it", () => {
    const note = "Science: Fewer than 30 credits need more.";
    expect(
      entriesOf(science, total, row(4, note), below).map(
        (entry) => entry.sentence,
      ),
    ).toEqual([undefined, note, "Select two science courses"]);
  });
});
