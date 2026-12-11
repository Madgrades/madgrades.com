import { describe, expect, it } from "vitest";
import { namesAfter, parseFlagChange } from "./flag-change.ts";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    data.set(name, value);
  }
  return data;
}

describe("parseFlagChange", () => {
  it("reads a flag row's form", () => {
    expect(parseFlagChange(form({ flag: "gpa-trends", on: "1" }))).toEqual({
      name: "gpa-trends",
      on: true,
    });
    expect(parseFlagChange(form({ flag: "gpa-trends", on: "0" }))).toEqual({
      name: "gpa-trends",
      on: false,
    });
  });

  it("refuses anything else", () => {
    expect(parseFlagChange(form({ flag: "gpa-trends" }))).toBeUndefined();
    expect(parseFlagChange(form({ flag: "a_b", on: "1" }))).toBeUndefined();
    expect(parseFlagChange(form({ on: "1" }))).toBeUndefined();
    expect(
      parseFlagChange(form({ flag: "gpa-trends", on: "yes" })),
    ).toBeUndefined();
  });
});

describe("namesAfter", () => {
  const allowed = new Set(["a", "b", "c"]);

  it("turns a flag on or off", () => {
    expect(namesAfter(["b"], { name: "a", on: true }, allowed)).toEqual([
      "a",
      "b",
    ]);
    expect(namesAfter(["a", "b"], { name: "a", on: false }, allowed)).toEqual([
      "b",
    ]);
  });

  it("never turns on a flag outside the allowed ones, and drops old ones", () => {
    expect(
      namesAfter(["gone", "a"], { name: "internal", on: true }, allowed),
    ).toEqual(["a"]);
  });
});
