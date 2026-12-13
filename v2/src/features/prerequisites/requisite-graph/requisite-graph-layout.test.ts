import { describe, expect, it } from "vitest";
import { nodeHeight, titleLines } from "./requisite-graph-layout.ts";

describe("titleLines", () => {
  it("keeps a short title on one line", () => {
    expect(titleLines("Programming II")).toEqual(["Programming II"]);
  });

  it("breaks a long title at a word, never cutting it", () => {
    const title = "Linear Algebra and Differential Equations";
    const lines = titleLines(title);
    expect(lines).toHaveLength(2);
    expect(lines.join(" ")).toBe(title);
    expect(lines[0]?.length ?? 0).toBeLessThanOrEqual(27);
  });
});

describe("nodeHeight", () => {
  it("fits a box to its lines, with no empty space under them", () => {
    expect(nodeHeight("3 courses")).toBe(44);
    expect(nodeHeight("Linear Algebra and Differential Equations")).toBe(57);
    expect(nodeHeight("")).toBe(28);
  });
});
