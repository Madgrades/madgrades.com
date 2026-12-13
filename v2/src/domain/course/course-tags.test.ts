import { describe, expect, it } from "vitest";
import { guideCourseUrl } from "./course-tags.ts";

describe("guideCourseUrl", () => {
  it("searches the Guide for the course as it lists it", () => {
    expect(guideCourseUrl("COMP SCI/E C E 252")).toBe(
      "https://guide.wisc.edu/search/?P=COMP%20SCI%2FE%20C%20E%20252",
    );
  });
});
