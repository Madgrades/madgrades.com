import type { DesignationList } from "../../domain/course/course-tags.ts";
import { designationsLead } from "./designation-lead.ts";
import { searchBoxLabels } from "./search-box.fixtures.ts";

// Every list the 2026-27 catalog prints, so each query sees whichever lists
// the API could suggest for it.
const catalog: readonly DesignationList[] = [
  ["Breadth", "Biological Science"],
  ["Breadth", "Humanities"],
  ["Breadth", "Literature"],
  ["Breadth", "Natural Science"],
  ["Breadth", "Physical Science"],
  ["Breadth", "Social Science"],
  ["Comm QR", "Communication A"],
  ["Comm QR", "Communication B"],
  ["Comm QR", "Quantitative Reasoning A"],
  ["Comm QR", "Quantitative Reasoning B"],
  ["Core GenEd", "Civics & Perspectives"],
  ["Core GenEd", "Communication & Literacy"],
  ["Core GenEd", "Humanities & Arts"],
  ["Core GenEd", "Mathematics & Quantitative Reasoning"],
  ["Core GenEd", "Natural Science & Wellness"],
  ["Core GenEd", "Social & Behavioral Science"],
  ["Ethnic St", "Ethnic Studies"],
  ["Frgn Lang", "2nd semester language"],
  ["Honors", "Honors Optional (%)"],
  ["L&S Credit", "L&S Liberal Arts and Science"],
  ["Level", "Advanced"],
  ["Level", "Elementary"],
].map(([category, value]) => ({
  slug: "x",
  category: category ?? "",
  value: value ?? "",
  courseCount: 1,
}));

const lead = (query: string) =>
  designationsLead(query, catalog, searchBoxLabels.designationTexts);

describe("designationsLead", () => {
  // The table in #842's description.
  it.each([
    ["a", false],
    ["b", false],
    ["s", false],
    ["h", false],
    ["ed", false],
    ["comm", true],
    ["social", false],
    ["physical", false],
    ["psych", false],
    ["comp sci", false],
    ["calc", false],
    ["econ 101", false],
    ["comm b", true],
    ["gen ed social", true],
    ["general education humanities", true],
  ] as const)("%j leads: %s", (query, leads) => {
    expect(lead(query)).toBe(leads);
  });

  it("needs a category word, not a value word alone", () => {
    expect(lead("social science")).toBe(false);
    expect(lead("social science breadth")).toBe(true);
    expect(lead("natural")).toBe(false);
    expect(lead("arts")).toBe(false);
    expect(lead("advanced")).toBe(false);
    expect(lead("advanced level")).toBe(true);
  });

  it("takes the API's other names for a category", () => {
    expect(lead("gened social")).toBe(true);
    expect(lead("ls")).toBe(true);
    expect(lead("l&s")).toBe(true);
    expect(lead("foreign language")).toBe(true);
    expect(lead("qr a")).toBe(true);
  });

  it("stays after the courses on a partial word or a word no list has", () => {
    expect(lead("gen ed soc")).toBe(false);
    expect(lead("com b")).toBe(false);
    expect(lead("gen ed psychology")).toBe(false);
    expect(lead("   ")).toBe(false);
    expect(
      designationsLead("gen ed social", [], searchBoxLabels.designationTexts),
    ).toBe(false);
  });
});
