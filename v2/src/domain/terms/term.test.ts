import { describe, expect, it } from "vitest";
import { byCode, termCodeOf, termFromCode } from "./term.ts";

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

  it("decodes registrar term codes into seasons and calendar years", () => {
    expect(termFromCode(1244)).toEqual({
      code: 1244,
      season: "spring",
      year: 2024,
      label: "Spring 2024",
    });
    expect(termFromCode(1252)).toEqual({
      code: 1252,
      season: "fall",
      year: 2024,
      label: "Fall 2024",
    });
    expect(termFromCode(1246)).toEqual({
      code: 1246,
      season: "summer",
      year: 2024,
      label: "Summer 2024",
    });
    expect(termFromCode(972)).toEqual({
      code: 972,
      season: "fall",
      year: 1996,
      label: "Fall 1996",
    });
    expect(termFromCode(1243)).toBeUndefined();
  });
});
