import { describe, expect, it } from "vitest";
import { majorSchool } from "./school.ts";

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
