import { afterEach, describe, expect, it } from "vitest";
import {
  formatAxisTicks,
  formatAcademicYear,
  formatAverage,
  formatCampusDate,
  formatCompactCount,
  formatCount,
  formatDay,
  formatGpa,
  formatPercent,
  formatRoughGpa,
  formatShortGpa,
  formatWholePercent,
} from "./format.ts";
import { withLocale } from "./i18n.ts";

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
    expect(formatRoughGpa(2.7)).toBe("2.7");
    expect(formatRoughGpa(3.25)).toBe("3.25");
    expect(formatRoughGpa(3)).toBe("3.0");
    expect(formatPercent(0.27354)).toBe("27.4%");
    expect(formatWholePercent(0.44)).toBe("44%");
  });
});

describe("dates", () => {
  const hostZone = process.env.TZ;
  afterEach(() => {
    process.env.TZ = hostZone;
  });

  // A day stored as midnight UTC and shown in a US zone read as the day
  // before: December 10 showed as December 9.
  it.each(["UTC", "America/Chicago", "America/Los_Angeles", "Asia/Shanghai"])(
    "shows a plain day as that day with the host in %s",
    (zone) => {
      process.env.TZ = zone;
      expect(formatDay("2026-12-10")).toBe("December 10, 2026");
      expect(withLocale("es", () => formatDay("2026-12-10"))).toBe(
        "10 de diciembre de 2026",
      );
      expect(withLocale("zh-CN", () => formatDay("2026-12-10"))).toBe(
        "2026年12月10日",
      );
    },
  );

  it("shows an instant as the day it is in Madison", () => {
    // 8:30 pm on December 10 in Madison is already December 11 in UTC.
    const evening = new Date("2026-12-11T02:30:00Z");
    expect(formatCampusDate(evening)).toBe("December 10, 2026");
    expect(formatCampusDate(new Date("2026-12-10T15:00:00Z"))).toBe(
      "December 10, 2026",
    );
  });
});

describe("formatAcademicYear", () => {
  it("writes the span with an en dash that never breaks across lines", () => {
    expect(formatAcademicYear("2025-26")).toBe("2025\u2060–\u206026");
    expect(formatAcademicYear("2026–27")).toBe("2026\u2060–\u206027");
    // A word joiner leaves no break opportunity on either side of the dash.
    expect(formatAcademicYear("2025-26").replace(/\u2060/g, "")).toBe(
      "2025–26",
    );
  });
});

describe("formatAxisTicks", () => {
  it("writes whole ticks without decimals", () => {
    expect(formatAxisTicks([0, 1, 2, 3, 4], "en")).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
    ]);
  });

  it("gives every tick one decimal when any has one", () => {
    expect(formatAxisTicks([2.5, 3, 3.5], "en")).toEqual(["2.5", "3.0", "3.5"]);
    expect(formatAxisTicks([2.5, 3, 3.5], "es")).toEqual(["2,5", "3,0", "3,5"]);
  });
});
