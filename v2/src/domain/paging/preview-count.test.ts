import { describe, expect, it } from "vitest";
import { previewCount } from "./preview-count.ts";

describe("previewCount", () => {
  it("shows a list no longer than the preview whole", () => {
    expect(previewCount(2, 3)).toBe(2);
    expect(previewCount(3, 3)).toBe(3);
  });

  it("shows the card instead of a button for a single extra", () => {
    expect(previewCount(4, 3)).toBe(4);
  });

  it("keeps the preview when two or more would be hidden", () => {
    expect(previewCount(5, 3)).toBe(3);
    expect(previewCount(40, 3)).toBe(3);
  });
});
