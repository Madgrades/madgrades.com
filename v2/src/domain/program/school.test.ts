import { describe, expect, it } from "vitest";
import { majorName, majorSchool } from "./school.ts";

describe("majorSchool", () => {
  it("prefers the school the data names", () => {
    expect(majorSchool("School of Human Ecology", "")).toBe(
      "School of Human Ecology",
    );
  });

  it("spells out an abbreviated qualifier", () => {
    expect(majorSchool("", "(L&S)")).toBe("College of Letters & Science");
    expect(majorSchool("", "(CALS)")).toBe(
      "College of Agricultural and Life Sciences",
    );
  });

  it("is empty for a qualifier that isn't a school", () => {
    expect(majorSchool("", "(Accelerated Program)")).toBe("");
    expect(majorSchool("", "")).toBe("");
  });
});

describe("majorSchool from the Guide's page", () => {
  it("names the school whose part of the Guide prints the major", () => {
    const at = (page: number) =>
      majorSchool("", "", { academicYear: "2026-27", page });
    expect(at(66)).toBe("College of Agricultural and Life Sciences");
    expect(at(1221)).toBe("College of Letters & Science");
    expect(at(2064)).toBe("School of Human Ecology");
  });

  it("is empty before the first school, after the index, or in another edition", () => {
    expect(majorSchool("", "", { academicYear: "2026-27", page: 9 })).toBe("");
    expect(majorSchool("", "", { academicYear: "2026-27", page: 2200 })).toBe(
      "",
    );
    expect(majorSchool("", "", { academicYear: "2025-26", page: 66 })).toBe("");
    expect(
      majorSchool("", "", { academicYear: "2026-27", page: undefined }),
    ).toBe("");
  });
});

describe("majorName", () => {
  it("drops a school abbreviation the school line spells out", () => {
    expect(majorName("Biology, BS (L&S)", "(L&S)")).toBe("Biology, BS");
    expect(majorName("Biology, BS (CALS)", "(CALS)")).toBe("Biology, BS");
  });

  it("keeps any other qualifier", () => {
    expect(
      majorName("Nursing, BSN (Accelerated Program)", "(Accelerated Program)"),
    ).toBe("Nursing, BSN (Accelerated Program)");
  });
});
