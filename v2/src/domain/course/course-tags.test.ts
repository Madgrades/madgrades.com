import { describe, expect, it } from "vitest";
import {
  designationLabel,
  designationsByCategory,
  type DesignationTexts,
  glossSource,
  guideCourseUrl,
} from "./course-tags.ts";
import { currentGuideCourses } from "./guide-archive.ts";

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

describe("glossSource", () => {
  // The search panel links the newest catalog under the notes' edition and
  // pages; a new edition needs the notes checked against it first.
  it("is the newest catalog's edition", () => {
    expect(currentGuideCourses.startsWith(glossSource.academicYear)).toBe(true);
  });
});

describe("designationsByCategory", () => {
  it("groups in first-seen order", () => {
    const d = (category: string, value: string) => ({
      slug: `${category}/${value}`,
      category,
      value,
      courseCount: 1,
    });
    const grouped = designationsByCategory([
      d("Level", "Advanced"),
      d("Breadth", "Humanities"),
      d("Level", "Elementary"),
    ]);
    expect([...grouped.keys()]).toEqual(["Level", "Breadth"]);
    expect(grouped.get("Level")?.map((x) => x.value)).toEqual([
      "Advanced",
      "Elementary",
    ]);
  });
});
