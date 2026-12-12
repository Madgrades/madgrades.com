import { describe, expect, it } from "vitest";
import {
  academicYearLabel,
  designationTag,
  guideCourseUrl,
} from "./course-tags.ts";

describe("designationTag", () => {
  it("puts a plain prefix before labels that need one", () => {
    expect(
      designationTag({
        category: "Breadth",
        value: "Humanities",
        someSections: false,
      }),
    ).toEqual({
      kind: "prefixed",
      prefix: "breadth",
      value: "Humanities",
      someSections: false,
    });
    expect(
      designationTag({
        category: "Level",
        value: "Intermediate",
        someSections: false,
      }),
    ).toMatchObject({ prefix: "level", value: "Intermediate" });
    expect(
      designationTag({
        category: "Core GenEd",
        value: "Humanities & Arts",
        someSections: false,
      }),
    ).toMatchObject({ prefix: "genEd", value: "Humanities & Arts" });
  });

  it("names L&S credit plainly and keeps labels that say what they are", () => {
    expect(
      designationTag({
        category: "L&S Credit",
        value: "L&S Liberal Arts and Science",
        someSections: false,
      }),
    ).toEqual({ kind: "lsCredit", someSections: false });
    expect(
      designationTag({
        category: "Comm QR",
        value: "Quantitative Reasoning A",
        someSections: false,
      }),
    ).toEqual({
      kind: "printed",
      text: "Quantitative Reasoning A",
      someSections: false,
    });
    expect(
      designationTag({
        category: "Honors",
        value: "Honors Optional (%)",
        someSections: true,
      }),
    ).toEqual({
      kind: "printed",
      text: "Honors Optional (%)",
      someSections: true,
    });
  });
});

describe("academicYearLabel", () => {
  it("writes a year span with an en dash", () => {
    expect(academicYearLabel("2025-26")).toBe("2025–26");
  });
});

describe("guideCourseUrl", () => {
  it("searches the Guide for the course as it lists it", () => {
    expect(guideCourseUrl("COMP SCI/E C E 252")).toBe(
      "https://guide.wisc.edu/search/?P=COMP%20SCI%2FE%20C%20E%20252",
    );
  });
});
