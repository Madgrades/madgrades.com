import { describe, expect, it } from "vitest";
import { sheetInState } from "./filter-sheet-history.ts";

describe("sheetInState", () => {
  it("names the sheet a sheet entry holds", () => {
    expect(sheetInState({ filterSheet: "course-filters" })).toBe(
      "course-filters",
    );
  });

  it("is undefined for any other entry", () => {
    expect(sheetInState(null)).toBeUndefined();
    expect(sheetInState({})).toBeUndefined();
    expect(sheetInState({ filterSheet: 1 })).toBeUndefined();
    expect(sheetInState("course-filters")).toBeUndefined();
  });
});
