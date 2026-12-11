import { describe, expect, it } from "vitest";
import {
  ambianceActive,
  ambianceDefaultOn,
  parseAmbiancePreference,
  parseSeasonOverride,
  resolveSeason,
  seasonForDate,
} from "./season.ts";

describe("seasonForDate", () => {
  it("returns new-year from Dec 31 through Jan 3", () => {
    expect(seasonForDate(new Date("2026-12-31T00:00:00Z"))).toBe("new-year");
    expect(seasonForDate(new Date("2027-01-01T12:00:00Z"))).toBe("new-year");
    expect(seasonForDate(new Date("2027-01-02T12:00:00Z"))).toBe("new-year");
    expect(seasonForDate(new Date("2027-01-03T23:59:59Z"))).toBe("new-year");
  });

  it("returns winter from Dec 1 through Feb 28/29 outside New Year", () => {
    expect(seasonForDate(new Date("2026-12-01T00:00:00Z"))).toBe("winter");
    expect(seasonForDate(new Date("2026-12-30T23:59:59Z"))).toBe("winter");
    expect(seasonForDate(new Date("2027-01-04T00:00:00Z"))).toBe("winter");
    expect(seasonForDate(new Date("2027-01-31T12:00:00Z"))).toBe("winter");
    expect(seasonForDate(new Date("2027-02-28T23:59:59Z"))).toBe("winter");
    expect(seasonForDate(new Date("2028-02-29T12:00:00Z"))).toBe("winter");
  });

  it("returns spring from Apr 1 through May 15", () => {
    expect(seasonForDate(new Date("2026-04-01T00:00:00Z"))).toBe("spring");
    expect(seasonForDate(new Date("2026-04-20T12:00:00Z"))).toBe("spring");
    expect(seasonForDate(new Date("2026-05-01T12:00:00Z"))).toBe("spring");
    expect(seasonForDate(new Date("2026-05-15T23:59:59Z"))).toBe("spring");
  });

  it("returns none outside all configured seasonal windows", () => {
    expect(seasonForDate(new Date("2026-03-01T00:00:00Z"))).toBe("none");
    expect(seasonForDate(new Date("2026-03-31T23:59:59Z"))).toBe("none");
    expect(seasonForDate(new Date("2026-05-16T00:00:00Z"))).toBe("none");
    expect(seasonForDate(new Date("2026-07-15T12:00:00Z"))).toBe("none");
    expect(seasonForDate(new Date("2026-11-30T23:59:59Z"))).toBe("none");
  });
});

describe("parseSeasonOverride", () => {
  it("parses supported season values case-insensitively", () => {
    expect(parseSeasonOverride("winter")).toBe("winter");
    expect(parseSeasonOverride("SPRING")).toBe("spring");
    expect(parseSeasonOverride(" new-year ")).toBe("new-year");
    expect(parseSeasonOverride("off")).toBe("none");
    expect(parseSeasonOverride("none")).toBe("none");
  });

  it("returns undefined for empty or unknown values", () => {
    expect(parseSeasonOverride(null)).toBeUndefined();
    expect(parseSeasonOverride(undefined)).toBeUndefined();
    expect(parseSeasonOverride("")).toBeUndefined();
    expect(parseSeasonOverride("summer")).toBeUndefined();
  });
});

describe("resolveSeason", () => {
  it("prefers a valid override over the calendar window", () => {
    const july = new Date("2026-07-15T12:00:00Z");
    const dec = new Date("2026-12-15T12:00:00Z");
    expect(resolveSeason(july, "winter")).toBe("winter");
    expect(resolveSeason(july, "spring")).toBe("spring");
    expect(resolveSeason(july, "new-year")).toBe("new-year");
    expect(resolveSeason(dec, "off")).toBe("none");
  });

  it("falls back to the date window when override is missing or invalid", () => {
    const dec = new Date("2026-12-15T12:00:00Z");
    expect(resolveSeason(dec, null)).toBe("winter");
    expect(resolveSeason(dec, "autumn")).toBe("winter");
  });
});

describe("ambianceDefaultOn", () => {
  it("leaves winter snow off unless the snowfall switch is on", () => {
    expect(
      ambianceDefaultOn("winter", {
        snowfallDefaultOn: false,
        previewed: false,
      }),
    ).toBe(false);
    expect(
      ambianceDefaultOn("winter", {
        snowfallDefaultOn: true,
        previewed: false,
      }),
    ).toBe(true);
  });

  it("turns winter snow on for a ?season= preview", () => {
    expect(
      ambianceDefaultOn("winter", {
        snowfallDefaultOn: false,
        previewed: true,
      }),
    ).toBe(true);
  });

  it("keeps spring petals and New Year confetti on by default", () => {
    for (const season of ["spring", "new-year"] as const) {
      expect(
        ambianceDefaultOn(season, {
          snowfallDefaultOn: false,
          previewed: false,
        }),
      ).toBe(true);
    }
  });

  it("is off when no season is active", () => {
    expect(
      ambianceDefaultOn("none", { snowfallDefaultOn: true, previewed: true }),
    ).toBe(false);
  });
});

describe("parseAmbiancePreference", () => {
  it("reads 1 as off and 0 as on", () => {
    expect(parseAmbiancePreference("1")).toBe("off");
    expect(parseAmbiancePreference("0")).toBe("on");
  });

  it("reads anything else as no choice", () => {
    expect(parseAmbiancePreference(null)).toBeNull();
    expect(parseAmbiancePreference("")).toBeNull();
    expect(parseAmbiancePreference("yes")).toBeNull();
  });
});

describe("ambianceActive", () => {
  it("follows the default when the visitor has not chosen", () => {
    expect(ambianceActive(null, false)).toBe(false);
    expect(ambianceActive(null, true)).toBe(true);
  });

  it("lets the visitor's choice win over the default", () => {
    expect(ambianceActive("on", false)).toBe(true);
    expect(ambianceActive("off", true)).toBe(false);
  });
});
