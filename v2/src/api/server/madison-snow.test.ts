import { describe, expect, it, vi } from "vitest";
import {
  createMadisonSnowLatch,
  snowSeenFromResponse,
  winterSeasonStartYear,
} from "./madison-snow.ts";

describe("winterSeasonStartYear", () => {
  it("maps December and January/February to the same winter season start year", () => {
    expect(winterSeasonStartYear(new Date("2026-12-16T19:00:00Z"))).toBe(2026);
    expect(winterSeasonStartYear(new Date("2027-01-15T12:00:00Z"))).toBe(2026);
    expect(winterSeasonStartYear(new Date("2027-02-28T12:00:00Z"))).toBe(2026);
  });

  it("returns undefined outside winter (including New Year and spring)", () => {
    expect(winterSeasonStartYear(new Date("2026-11-30T12:00:00Z"))).toBe(
      undefined,
    );
    expect(winterSeasonStartYear(new Date("2026-12-31T12:00:00Z"))).toBe(
      undefined,
    );
    expect(winterSeasonStartYear(new Date("2027-04-15T12:00:00Z"))).toBe(
      undefined,
    );
  });
});

describe("snowSeenFromResponse", () => {
  it("stays false when past days are dry and current snow is 0, even if today forecasts snow", () => {
    const body = {
      current: { time: "2026-12-16T13:00", snowfall: 0 },
      daily: {
        time: ["2026-11-01", "2026-12-15", "2026-12-16"],
        snowfall_sum: [0, 0, 5.2],
      },
    };
    expect(snowSeenFromResponse(body, 2026)).toBe(false);
  });

  it("turns true as soon as current snowfall is above 0", () => {
    const body = {
      current: { time: "2026-12-16T22:00", snowfall: 0.2 },
      daily: {
        time: ["2026-12-15", "2026-12-16"],
        snowfall_sum: [0, 2.5],
      },
    };
    expect(snowSeenFromResponse(body, 2026)).toBe(true);
  });

  it("turns true when a completed day on or after Nov 1 had >= 0.5 cm", () => {
    const body = {
      current: { time: "2027-01-10T10:00", snowfall: 0 },
      daily: {
        time: ["2026-10-20", "2026-12-16", "2027-01-10"],
        snowfall_sum: [0, 3.4, 0],
      },
    };
    expect(snowSeenFromResponse(body, 2026)).toBe(true);
  });

  it("ignores October snow before Nov 1 and tiny trace values under 0.5 cm", () => {
    const body = {
      current: { time: "2026-12-10T10:00", snowfall: 0 },
      daily: {
        time: ["2026-10-28", "2026-11-20", "2026-12-10"],
        snowfall_sum: [4.0, 0.2, 0],
      },
    };
    expect(snowSeenFromResponse(body, 2026)).toBe(false);
  });
});

describe("createMadisonSnowLatch", () => {
  it("latches true for the season and stops polling until next winter", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          current: { time: "2026-12-16T22:15", snowfall: 0.4 },
          daily: { time: ["2026-12-16"], snowfall_sum: [1.5] },
        }),
        { status: 200 },
      ),
    );
    const latch = createMadisonSnowLatch(fetchMock, true);

    expect(latch.hasSnowed(new Date("2026-12-16T22:15:00Z"))).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.waitFor(() => {
      expect(latch.hasSnowed(new Date("2026-12-16T22:16:00Z"))).toBe(true);
    });

    expect(latch.hasSnowed(new Date("2027-02-01T12:00:00Z"))).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(latch.hasSnowed(new Date("2027-12-02T12:00:00Z"))).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never fetches when disabled", () => {
    const fetchMock = vi.fn<typeof fetch>();
    const latch = createMadisonSnowLatch(fetchMock, false);
    expect(latch.hasSnowed(new Date("2026-12-16T22:15:00Z"))).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
