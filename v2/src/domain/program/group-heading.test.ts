import { describe, expect, it } from "vitest";
import type { RequirementGroup } from "./major.ts";
import { groupHeading } from "./group-heading.ts";

function group(section: string, label: string): RequirementGroup {
  return {
    number: 1,
    section,
    label,
    rule: { kind: "unstated" },
    lines: [],
    ranges: [],
  };
}

describe("groupHeading", () => {
  it("drops the rule's wording from the label", () => {
    expect(
      groupHeading(group("ECONOMICS", "Microeconomic Theory (complete one):")),
    ).toBe("Microeconomic Theory");
    expect(groupHeading(group("ECONOMICS", "Two Core ECON courses:"))).toBe(
      "Two Core ECON courses",
    );
  });

  it("uses the inner section heading when the label is only the rule", () => {
    expect(
      groupHeading(
        group("ADDITIONAL MATHEMATICS Linear Algebra", "Complete one:"),
      ),
    ).toBe("Linear Algebra");
    expect(
      groupHeading(
        group(
          "ADVANCED COMPUTER SCIENCE COURSES Theory of Computer Science",
          "Complete one:",
        ),
      ),
    ).toBe("Theory of Computer Science");
  });

  it("puts an upper-case section in sentence case", () => {
    expect(groupHeading(group("BASIC COMPUTER SCIENCES", ""))).toBe(
      "Basic computer sciences",
    );
    expect(
      groupHeading(
        group("REQUIREMENTS FOR THE MAJOR FOUNDATIONAL MATH COURSES", ""),
      ),
    ).toBe("Foundational math courses");
  });

  it("ignores a label made of a table row's pieces", () => {
    for (const label of [
      "3-4 Asia",
      "303 Nonviolence",
      "3-4 Present)",
      "AFRICAN/3 FOLKLORE The African Storyteller",
      "Survey of Selected Global Hand Drumming Traditions 3-4",
    ]) {
      expect(
        groupHeading(group("Cultural and Historical Studies", label)),
      ).toBe("Cultural and Historical Studies");
    }
    expect(groupHeading(group("Core", "Semester 1 (Fall)"))).toBe(
      "Semester 1 (Fall)",
    );
  });

  it("ignores a label that is a credits cell", () => {
    expect(groupHeading(group("Literature", "3-4"))).toBe("Literature");
    expect(groupHeading(group("Core", "Credits"))).toBe("Core");
  });

  it("ignores a label that is a sentence", () => {
    expect(
      groupHeading(
        group(
          "Electives",
          "It is important to consult early in the second year with the undergraduate advisor",
        ),
      ),
    ).toBe("Electives");
  });

  it("keeps a label that names the group", () => {
    expect(groupHeading(group("Introductory Biology", "Option A:"))).toBe(
      "Option A",
    );
  });
  it("drops a rule worded after a colon", () => {
    expect(
      groupHeading(group("FOUNDATIONAL", "Data Modeling: complete both")),
    ).toBe("Data Modeling");
  });
});
