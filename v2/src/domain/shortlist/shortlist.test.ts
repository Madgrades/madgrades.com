import { describe, expect, it } from "vitest";
import {
  addToShortlist,
  isValidCourseCode,
  normalizeShortlistCodes,
  parseShortlist,
  parseShortlistCodesParam,
  parseShortlistViewParam,
  removeFromShortlist,
  serializeShortlist,
  shortlistLimit,
  shortlistSharePath,
  shortlistTimeframeAvailability,
  shortlistViews,
  toggleShortlist,
  type ShortlistCourse,
} from "./shortlist.ts";

describe("shortlist domain", () => {
  it("validates course codes", () => {
    expect(isValidCourseCode("gxsj")).toBe(true);
    expect(isValidCourseCode("e93114a0-6e8a-35fa-9153-a4cd091e9943")).toBe(
      true,
    );
    expect(isValidCourseCode("")).toBe(false);
    expect(isValidCourseCode("bad/code")).toBe(false);
    expect(isValidCourseCode("bad code")).toBe(false);
  });

  it("normalizes, deduplicates and caps codes at shortlistLimit", () => {
    const many = Array.from({ length: shortlistLimit + 3 }, (_, i) => `c${String(i)}`);
    expect(
      normalizeShortlistCodes([
        "gxsj",
        " gmup ",
        "gxsj",
        "bad/id",
        123,
        ...many,
      ]),
    ).toEqual(["gxsj", "gmup", ...many.slice(0, shortlistLimit - 2)]);
  });

  it("parses and serializes versioned localStorage payloads", () => {
    const serialized = serializeShortlist(["gxsj", "gmup"]);
    expect(parseShortlist(serialized)).toEqual(["gxsj", "gmup"]);
    expect(parseShortlist(null)).toEqual([]);
    expect(parseShortlist("not json")).toEqual([]);
    expect(parseShortlist(JSON.stringify({ v: 2, codes: ["gxsj"] }))).toEqual(
      [],
    );
  });

  it("adds, removes and toggles while enforcing capacity", () => {
    const all = Array.from({ length: shortlistLimit }, (_, i) => `c${String(i)}`);
    let list: readonly string[] = [];
    for (const code of [...all, "overflow"]) {
      list = addToShortlist(list, code);
    }
    expect(list).toHaveLength(shortlistLimit);
    expect(list).toEqual(all);

    list = removeFromShortlist(list, "c1");
    expect(list).toHaveLength(shortlistLimit - 1);
    expect(list).not.toContain("c1");

    list = toggleShortlist(list, "overflow");
    expect(list).toHaveLength(shortlistLimit);
    expect(list).toContain("overflow");

    list = toggleShortlist(list, "c0");
    expect(list).toHaveLength(shortlistLimit - 1);
    expect(list).not.toContain("c0");
  });

  it("parses share query parameters and builds share paths", () => {
    expect(parseShortlistCodesParam("gxsj,gmup,gxsj,bad/1")).toEqual([
      "gxsj",
      "gmup",
    ]);
    expect(parseShortlistCodesParam("")).toEqual([]);
    expect(parseShortlistCodesParam(null)).toEqual([]);
    expect(shortlistSharePath(["gxsj", "gmup"])).toBe(
      "/shortlist?courses=gxsj,gmup",
    );
    expect(shortlistSharePath(["gxsj", "gmup"], shortlistViews.cards)).toBe(
      "/shortlist?courses=gxsj,gmup&view=cards",
    );
    expect(shortlistSharePath(["gxsj", "gmup"], shortlistViews.columns)).toBe(
      "/shortlist?courses=gxsj,gmup&view=columns",
    );
    expect(
      shortlistSharePath(["gxsj", "gmup"], shortlistViews.columns, {
        kind: "preset",
        preset: "5y",
      }),
    ).toBe("/shortlist?courses=gxsj,gmup&view=columns&range=5y");
    expect(
      shortlistSharePath(["gxsj", "gmup"], shortlistViews.cards, {
        kind: "preset",
        preset: "all",
      }),
    ).toBe("/shortlist?courses=gxsj,gmup&view=cards");
    expect(
      shortlistSharePath(["gxsj", "gmup"], shortlistViews.columns, {
        kind: "custom",
        fromCode: 1212,
        toCode: 1244,
      }),
    ).toBe("/shortlist?courses=gxsj,gmup&view=columns&from=1212&to=1244");
    expect(shortlistSharePath([], shortlistViews.cards)).toBe("/shortlist");
    expect(parseShortlistViewParam("cards")).toBe("cards");
    expect(parseShortlistViewParam("columns")).toBe("columns");
    expect(parseShortlistViewParam("grid")).toBeUndefined();
    expect(parseShortlistViewParam(null)).toBeUndefined();
  });

  it("computes combined timeframe availability for empty, mixed, and all-retired shortlists", () => {
    const makeCourse = (
      code: string,
      has5y: boolean,
      has10y: boolean,
    ): ShortlistCourse => ({
      code,
      title: code,
      href: `/courses/${code}`,
      listings: [code],
      grades: { kind: "none" },
      gpa: undefined,
      gpaPlace: undefined,
      totalGraded: 0,
      range: undefined,
      timeframeAvailability: { has5y, has10y },
      offering: undefined,
      recentYears: [],
      gradedPerYear: 0,
      lastTaught: undefined,
      level: undefined,
    });

    expect(shortlistTimeframeAvailability([])).toEqual({
      has5y: true,
      has10y: true,
    });
    expect(
      shortlistTimeframeAvailability([
        makeCourse("gxsj", true, true),
        makeCourse("yvcq", false, false),
      ]),
    ).toEqual({ has5y: true, has10y: true });
    expect(
      shortlistTimeframeAvailability([
        makeCourse("yvcq", false, false),
        makeCourse("old2", false, true),
      ]),
    ).toEqual({ has5y: false, has10y: true });
    expect(
      shortlistTimeframeAvailability([makeCourse("yvcq", false, false)]),
    ).toEqual({ has5y: false, has10y: false });
  });
});
