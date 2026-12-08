import { describe, expect, it } from "vitest";
import { coordinate, gridPath, percent } from "./chart-geometry.ts";

describe("coordinate", () => {
  it("keeps one decimal", () => {
    expect(coordinate(179.46169573060735)).toBe("179.5");
    expect(coordinate(16.949152542372882)).toBe("16.9");
  });

  it("writes whole numbers without a decimal", () => {
    expect(coordinate(240)).toBe("240");
    expect(coordinate(-0.04)).toBe("0");
  });
});

describe("percent", () => {
  it("keeps two decimals", () => {
    expect(percent(0.00847457627118644)).toBe("0.85%");
    expect(percent(0.4999999999999999)).toBe("50%");
    expect(percent(1)).toBe("100%");
  });
});

describe("gridPath", () => {
  it("draws one segment per line", () => {
    expect(gridPath([240, 120.04, 0], 700)).toBe(
      "M0,240H700M0,120H700M0,0H700",
    );
  });
});
