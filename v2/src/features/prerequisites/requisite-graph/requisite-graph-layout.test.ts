import { describe, expect, it } from "vitest";
import { titleLines } from "./requisite-graph-layout.ts";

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
