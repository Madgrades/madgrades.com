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
  shortlistCourseSourcesHref,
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

describe("shortlistCourseSourcesHref", () => {
  it("preserves explicit range params and #sources hash across all timeframes", () => {
    expect(
      shortlistCourseSourcesHref("/courses/gxsj/introduction-to-algorithms"),
    ).toBe("/courses/gxsj/introduction-to-algorithms?range=all#sources");
    expect(
      shortlistCourseSourcesHref("/courses/gxsj/introduction-to-algorithms", {
        kind: "preset",
        preset: "all",
      }),
    ).toBe("/courses/gxsj/introduction-to-algorithms?range=all#sources");
    expect(
      shortlistCourseSourcesHref("/courses/gxsj/introduction-to-algorithms", {
        kind: "preset",
        preset: "5y",
      }),
    ).toBe("/courses/gxsj/introduction-to-algorithms?range=5y#sources");
    expect(
      shortlistCourseSourcesHref("/courses/gxsj/introduction-to-algorithms", {
        kind: "preset",
        preset: "10y",
      }),
    ).toBe("/courses/gxsj/introduction-to-algorithms?range=10y#sources");
    expect(
      shortlistCourseSourcesHref("/courses/gxsj/introduction-to-algorithms", {
        kind: "custom",
        fromCode: 1204,
        toCode: 1264,
      }),
    ).toBe(
      "/courses/gxsj/introduction-to-algorithms?from=1204&to=1264#sources",
    );
  });

  it("forces range=all when the course fell back to all-time data", () => {
    expect(
      shortlistCourseSourcesHref(
        "/courses/old1/retired-course",
        { kind: "preset", preset: "5y" },
        true,
      ),
    ).toBe("/courses/old1/retired-course?range=all#sources");
  });
});
