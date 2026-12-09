import { describe, expect, it } from "vitest";
import {
  formatAverage,
  formatCount,
  formatGpa,
  formatPercent,
  formatShortGpa,
  formatWholePercent,
} from "./format.ts";

describe("format", () => {
  it("formats counts and averages like today's explore table", () => {
    expect(formatCount(52865)).toBe("52,865");
    expect(formatAverage(316.63)).toBe("316.6");
    expect(formatAverage(230)).toBe("230");
  });

  it("formats GPAs and shares", () => {
    expect(formatGpa(2.97812)).toBe("2.978");
    expect(formatShortGpa(3.0943)).toBe("3.09");
    expect(formatPercent(0.27354)).toBe("27.4%");
    expect(formatWholePercent(0.44)).toBe("44%");
  });
});
