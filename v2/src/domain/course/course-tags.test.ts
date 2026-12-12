import { describe, expect, it } from "vitest";
import { academicYearLabel, guideCourseUrl } from "./course-tags.ts";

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
