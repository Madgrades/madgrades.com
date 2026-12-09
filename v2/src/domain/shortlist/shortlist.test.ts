import { describe, expect, it } from "vitest";
import {
  addToShortlist,
  isValidCourseCode,
  normalizeShortlistCodes,
  parseShortlist,
  parseShortlistCodesParam,
  removeFromShortlist,
  serializeShortlist,
  shortlistLimit,
  shortlistSharePath,
  toggleShortlist,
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

  it("normalizes, deduplicates and caps codes at 4", () => {
    expect(
      normalizeShortlistCodes([
        "gxsj",
        " gmup ",
        "gxsj",
        "bad/id",
        123,
        "kxsx",
        "ixjw",
        "extra",
      ]),
    ).toEqual(["gxsj", "gmup", "kxsx", "ixjw"]);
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
    let list: readonly string[] = [];
    for (const code of ["a", "b", "c", "d", "e"]) {
      list = addToShortlist(list, code);
    }
    expect(list).toHaveLength(shortlistLimit);
    expect(list).toEqual(["a", "b", "c", "d"]);

    list = removeFromShortlist(list, "b");
    expect(list).toEqual(["a", "c", "d"]);

    list = toggleShortlist(list, "e");
    expect(list).toEqual(["a", "c", "d", "e"]);

    list = toggleShortlist(list, "a");
    expect(list).toEqual(["c", "d", "e"]);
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
    expect(shortlistSharePath([])).toBe("/shortlist");
  });
});
