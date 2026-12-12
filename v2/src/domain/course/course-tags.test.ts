import { describe, expect, it } from "vitest";
import {
  academicYearLabel,
  designationLabel,
  type DesignationTexts,
  guideCourseUrl,
} from "./course-tags.ts";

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

describe("designationLabel", () => {
  const texts: DesignationTexts = {
    genEd: "Gen Ed",
    breadth: "Breadth",
    level: "Level",
    lsCredit: "L&S credit",
    communication: "Communication",
    quantitativeReasoning: "Quantitative Reasoning",
    ethnicStudies: "Ethnic Studies",
    language: "Language",
    honors: "Honors",
    graduate: "Graduate work",
    workplace: "Workplace",
    lsCreditValue: "Counts as liberal arts and science credit",
  };
  const label = (category: string, value: string) =>
    designationLabel({ category, value }, texts);

  it("names a category by its plain word and keeps the printed value", () => {
    expect(label("Core GenEd", "Social & Behavioral Science")).toEqual({
      label: "Gen Ed",
      value: "Social & Behavioral Science",
    });
  });

  it("splits Comm QR on its value", () => {
    expect(label("Comm QR", "Quantitative Reasoning A").label).toBe(
      "Quantitative Reasoning",
    );
    expect(label("Comm QR", "Communication B").label).toBe("Communication");
  });

  it("says what L&S credit means and keeps an unknown category as printed", () => {
    expect(label("L&S Credit", "L&S Liberal Arts and Science").value).toBe(
      "Counts as liberal arts and science credit",
    );
    expect(label("New Thing", "Yes")).toEqual({
      label: "New Thing",
      value: "Yes",
    });
  });
});
