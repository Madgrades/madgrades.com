import { describe, expect, it } from "vitest";
import { overlayInState } from "./overlay-history.ts";

describe("overlayInState", () => {
  it("names the popup an overlay entry holds", () => {
    expect(overlayInState({ overlay: "course-filters" })).toBe(
      "course-filters",
    );
  });

  it("is undefined for any other entry", () => {
    expect(overlayInState(null)).toBeUndefined();
    expect(overlayInState({})).toBeUndefined();
    expect(overlayInState({ overlay: 1 })).toBeUndefined();
    expect(overlayInState("course-filters")).toBeUndefined();
  });
});
