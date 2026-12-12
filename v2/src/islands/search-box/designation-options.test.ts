import type { DesignationList } from "../../domain/course/course-tags.ts";
import { designationsLead } from "./designation-options.tsx";
import { searchBoxLabels } from "./search-box.fixtures.ts";

const list = (category: string, value: string): DesignationList => ({
  slug: "x",
  category,
  value,
  courseCount: 1,
});
const socialScience = list("Core GenEd", "Social & Behavioral Science");
const communicationB = list("Comm QR", "Communication B");
const lead = (query: string, lists: readonly DesignationList[]) =>
  designationsLead(query, lists, searchBoxLabels.designationTexts);

describe("designationsLead", () => {
  it("leads when every word is a whole word of a list's name", () => {
    expect(lead("gen ed social", [socialScience])).toBe(true);
    expect(lead("GenEd Social", [socialScience])).toBe(true);
    expect(lead("comm b", [communicationB])).toBe(true);
    expect(lead("communication b", [socialScience, communicationB])).toBe(true);
  });

  it("stays after the courses on a partial word", () => {
    expect(lead("gen ed soc", [socialScience])).toBe(false);
    expect(lead("com b", [communicationB])).toBe(false);
  });

  it("stays after the courses when a word names no list", () => {
    expect(lead("social psychology", [socialScience])).toBe(false);
    expect(lead("   ", [socialScience])).toBe(false);
    expect(lead("gen ed social", [])).toBe(false);
  });
});
