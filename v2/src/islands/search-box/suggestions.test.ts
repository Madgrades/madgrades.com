import { describe, expect, it } from "vitest";
import { courseCode, moveActive } from "./suggestions.ts";

describe("courseCode", () => {
  it("names each subject with the number", () => {
    expect(
      courseCode(
        { subjectCodes: ["266"], number: "577" },
        { "266": "COMP SCI" },
      ),
    ).toBe("COMP SCI 577");
    expect(
      courseCode(
        { subjectCodes: ["1", "2"], number: "101" },
        { "1": "BIOLOGY", "2": "ZOOLOGY" },
      ),
    ).toBe("BIOLOGY 101, ZOOLOGY 101");
  });
});

describe("moveActive", () => {
  it("wraps through the input", () => {
    expect(moveActive(-1, 3, "ArrowDown")).toBe(0);
    expect(moveActive(2, 3, "ArrowDown")).toBe(-1);
    expect(moveActive(-1, 3, "ArrowUp")).toBe(2);
    expect(moveActive(0, 0, "ArrowDown")).toBe(-1);
  });
});
