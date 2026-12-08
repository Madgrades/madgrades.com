import { describe, expect, it } from "vitest";
import { byCode, termCodeOf } from "./term.ts";

describe("term", () => {
  it("reads codes from resource names", () => {
    expect(termCodeOf("terms/1252")).toBe(1252);
    expect(termCodeOf("terms/972")).toBe(972);
    expect(termCodeOf("terms/x")).toBeUndefined();
  });

  it("orders Fall 1996 before Fall 2024", () => {
    const sorted = [{ code: 1252 }, { code: 972 }].sort(byCode);
    expect(sorted.map((t) => t.code)).toEqual([972, 1252]);
  });
});
