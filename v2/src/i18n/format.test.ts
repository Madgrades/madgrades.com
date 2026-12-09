import { describe, expect, it } from "vitest";
import {
  formatAverage,
  formatCompactCount,
  formatCount,
  formatGpa,
  formatPercent,
  formatShortGpa,
  formatWholePercent,
} from "./format.ts";

describe("format", () => {
  it("formats counts, compact counts, and whole averages", () => {
    expect(formatCount(52865)).toBe("52,865");
    expect(formatCompactCount(405078)).toBe("405K");
    expect(formatCompactCount(32500)).toBe("32.5K");
    expect(formatCompactCount(18189)).toBe("18.2K");
    expect(formatCompactCount(420)).toBe("420");
    expect(formatAverage(316.63)).toBe("317");
    expect(formatAverage(230)).toBe("230");
  });

  it("formats GPAs and shares", () => {
    expect(formatGpa(2.97812)).toBe("2.978");
    expect(formatShortGpa(3.0943)).toBe("3.09");
    expect(formatPercent(0.27354)).toBe("27.4%");
    expect(formatWholePercent(0.44)).toBe("44%");
  });
});
